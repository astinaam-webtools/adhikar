#!/usr/bin/env node
/**
 * Dev-only: fetch raw law text from bdlaws.minlaw.gov.bd into data/raw/.
 * Fallback order per source:
 *   1) section URL
 *   2) act-details page (live)
 *   3) local cache data/raw/_cache/act-{actId}.txt
 *
 * Usage: node scripts/fetch-laws.mjs
 *        node scripts/fetch-laws.mjs --cache-only
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCES_PATH = path.join(__dirname, 'law-sources.json');
const RAW_DIR = path.join(ROOT, 'data', 'raw');
const CACHE_DIR = path.join(RAW_DIR, '_cache');

const USER_AGENT =
  'AdhikarLawFetcher/1.0 (+https://github.com/adhikar; dev corpus pipeline)';
const cacheOnly = process.argv.includes('--cache-only');

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function isErrorPage(text) {
  return (
    /HTTP Status 500/i.test(text) ||
    /Internal Server Error/i.test(text) ||
    text.length < 80
  );
}

/** Extract one section body from a full act dump (markdown or plain text). */
function extractSectionFromActText(actText, section) {
  const escaped = String(section).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Match forms used on bdlaws dumps:
  //   "54. ..."
  //   "54.(1) ..."
  //   "74 [54. (1) ..."   (footnote marker + bracketed section)
  //   "[54. (1) ..."
  const startRe = new RegExp(
    `(?:^|\\n)\\s*(?:\\d+\\s+)?\\[?${escaped}\\.\\s*(?:\\(\\d+\\)\\s*)?`,
    'm'
  );
  const startMatch = startRe.exec(actText);
  if (!startMatch) return null;

  const matchStart = startMatch.index + (actText[startMatch.index] === '\n' ? 1 : 0);
  const afterStart = startMatch.index + startMatch[0].length;

  const rest = actText.slice(afterStart);
  // Next section: "55." / "54A." / "75 [54A." / "24 [34."
  const nextRe =
    /\n\s*(?:\d+\s+)?\[?\d+[A-Za-z]?\.(\s|\()/m;
  const nextMatch = nextRe.exec(rest);
  let bodyEnd = nextMatch ? afterStart + nextMatch.index : actText.length;

  // Drop the short heading line that sits above the next section number
  if (nextMatch) {
    const beforeNext = actText.slice(afterStart, bodyEnd);
    const headingStrip = beforeNext.replace(/\n+[^\n]{3,160}\s*$/, '');
    if (headingStrip.length > 20) {
      bodyEnd = afterStart + headingStrip.length;
    }
  }

  // Body starts AFTER the matched "54." / "74 [54. (1)" header
  let block = actText.slice(afterStart, bodyEnd).trim();
  block = block.replace(/^\]\s*/, ''); // close leftover from "[54. (1)" match
  block = block.replace(/\]\s*$/, ''); // trailing amendment bracket on footnoted sections
  block = block.trim();
  // Optional title line immediately above the section number
  const before = actText.slice(Math.max(0, matchStart - 200), matchStart);
  const titleMatch = before.match(/\n([^\n]{8,120})\n\s*$/);
  const raw_title = titleMatch ? titleMatch[1].trim() : `Section ${section}`;

  return { raw_title, raw_content: block };
}

function extractFromSectionPage(text, section) {
  if (isErrorPage(text)) return null;

  // Prefer structured extract; skip blunt page dumps (act-details/cache are better).
  const extracted = extractSectionFromActText(text, section);
  if (extracted && extracted.raw_content.length > 20) {
    return extracted;
  }
  return null;
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  });
  const buf = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return buf;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readLocalActCache(actId) {
  const p = path.join(CACHE_DIR, `act-${actId}.txt`);
  if (!fs.existsSync(p)) return null;
  return fs.readFileSync(p, 'utf8');
}

function writeLocalActCache(actId, text) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(path.join(CACHE_DIR, `act-${actId}.txt`), text, 'utf8');
}

async function resolveSource(source, actCache) {
  const result = {
    sourceUrl: source.url,
    fetchedAt: new Date().toISOString(),
    act_name: source.act_name,
    section: source.section,
    raw_title: '',
    raw_content: '',
    fetchMethod: null,
    error: null,
  };

  if (!cacheOnly) {
    // 1) Section page
    try {
      const html = await fetchText(source.url);
      const text = htmlToText(html);
      const extracted = extractFromSectionPage(text, source.section);
      if (extracted) {
        result.raw_title = extracted.raw_title;
        result.raw_content = extracted.raw_content;
        result.fetchMethod = 'section-url';
        return result;
      }
      result.error = 'section page unusable (error page or empty)';
    } catch (e) {
      result.error = `section-url: ${e.message}`;
    }

    // 2) Live act-details
    if (source.actDetailsUrl) {
      try {
        let actText = actCache.get(source.actId);
        if (!actText) {
          const html = await fetchText(source.actDetailsUrl);
          actText = htmlToText(html);
          if (!isErrorPage(actText)) {
            actCache.set(source.actId, actText);
            writeLocalActCache(source.actId, actText);
          } else {
            throw new Error('act-details returned error page');
          }
        }
        const extracted = extractSectionFromActText(actText, source.section);
        if (extracted) {
          result.sourceUrl = source.actDetailsUrl;
          result.raw_title = extracted.raw_title;
          result.raw_content = extracted.raw_content;
          result.fetchMethod = 'act-details';
          result.error = null;
          return result;
        }
        result.error = `act-details: section ${source.section} not found`;
      } catch (e) {
        result.error = `act-details: ${e.message}`;
      }
    }
  }

  // 3) Local cache
  const cached = actCache.get(source.actId) || readLocalActCache(source.actId);
  if (cached) {
    actCache.set(source.actId, cached);
    const extracted = extractSectionFromActText(cached, source.section);
    if (extracted) {
      result.sourceUrl = `local-cache:act-${source.actId}.txt`;
      result.raw_title = extracted.raw_title;
      result.raw_content = extracted.raw_content;
      result.fetchMethod = 'local-cache';
      result.error = null;
      return result;
    }
    result.error = `local-cache: section ${source.section} not found`;
  }

  if (!result.error) {
    result.error = 'all fetch methods failed';
  }
  return result;
}

async function main() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(CACHE_DIR, { recursive: true });

  const config = JSON.parse(fs.readFileSync(SOURCES_PATH, 'utf8'));
  const actCache = new Map();
  let ok = 0;
  let failed = 0;

  console.log(`[laws:fetch] ${cacheOnly ? 'cache-only' : 'live+cache'} · ${config.sources.length} sources`);

  for (let i = 0; i < config.sources.length; i += 1) {
    const source = config.sources[i];
    if (!cacheOnly && i > 0) {
      await sleep(350);
    }

    const resolved = await resolveSource(source, actCache);
    const outPath = path.join(RAW_DIR, `${source.slug}.json`);

    if (resolved.raw_content) {
      const payload = {
        sourceUrl: resolved.sourceUrl,
        fetchedAt: resolved.fetchedAt,
        act_name: resolved.act_name,
        section: resolved.section,
        raw_title: resolved.raw_title,
        raw_content: resolved.raw_content,
        fetchMethod: resolved.fetchMethod,
        category: source.category || null,
      };
      fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
      ok += 1;
      console.log(`  ✓ ${source.slug} via ${resolved.fetchMethod} (${resolved.raw_content.length} chars)`);
    } else {
      failed += 1;
      const errPayload = {
        sourceUrl: source.url,
        fetchedAt: resolved.fetchedAt,
        act_name: source.act_name,
        section: source.section,
        raw_title: '',
        raw_content: '',
        fetchMethod: null,
        error: resolved.error,
        category: source.category || null,
      };
      fs.writeFileSync(outPath, JSON.stringify(errPayload, null, 2) + '\n', 'utf8');
      console.error(`  ✗ ${source.slug}: ${resolved.error}`);
    }
  }

  console.log(`[laws:fetch] done · ok=${ok} failed=${failed}`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('[laws:fetch] fatal:', err);
  process.exit(1);
});
