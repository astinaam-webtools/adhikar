import { Law, FAQ } from '../types';
import { mapBanglaDigits } from './digits';

export type ScoredLaw = { law: Law; score: number };
export type ScoredFAQ = { faq: FAQ; score: number };
export type RetrievalResult = {
  laws: ScoredLaw[];
  faqs: ScoredFAQ[];
  confidence: 'high' | 'low';
};

export const HIGH_CONFIDENCE_THRESHOLD = 8;

const STOP_TOKENS = new Set([
  'to',
  'or',
  'in',
  'on',
  'is',
  'my',
  'the',
  'a',
  'an',
  'of',
  'for',
  'and',
  'ki',
  'ke',
  'er',
  'section',
  'dara',
  'ধারা',
  'dhara',
  'article',
  'অনুচ্ছেদ',
]);

const INTENT_CATEGORY_BOOST: Record<
  string,
  Partial<Record<NonNullable<Law['category']>, number>>
> = {
  arrest: { arrest: 4, constitutional: 2 },
  remand: { remand: 5, arrest: 2 },
  phone_search: { cyber: 5 },
  home_search: { general: 1, cyber: 1 },
  badge_id: { arrest: 4 },
  women_arrest: { general: 3, arrest: 2 },
  general_rights: { constitutional: 3, arrest: 1 },
};

const INTENT_FAQ_BOOST: Record<string, Partial<Record<FAQ['category'], number>>> = {
  arrest: { arrest: 4, rights: 2 },
  remand: { remand: 5, rights: 1 },
  phone_search: { search: 5 },
  home_search: { search: 5 },
  badge_id: { arrest: 3 },
  women_arrest: { rights: 5, arrest: 2 },
  general_rights: { rights: 3, general: 2 },
};

function fieldHaystack(...parts: (string | undefined | null)[]): string {
  return mapBanglaDigits(parts.filter(Boolean).join(' ').toLowerCase());
}

function tokenMatches(haystack: string, token: string): boolean {
  const t = token.toLowerCase();
  if (!t || STOP_TOKENS.has(t)) return false;
  if (t.length <= 2) {
    // Short tokens: whole-word only
    const re = new RegExp(`(?:^|\\s)${escapeRe(t)}(?:\\s|$)`);
    return re.test(haystack);
  }
  if (t.length === 3) {
    const re = new RegExp(`(?:^|\\s)${escapeRe(t)}(?:\\s|$)`);
    return re.test(haystack);
  }
  return haystack.includes(t);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countTokenHits(haystack: string, tokens: string[]): number {
  let hits = 0;
  for (const token of tokens) {
    if (tokenMatches(haystack, token)) hits += 1;
  }
  return hits;
}

function extractSectionNumbers(tokens: string[]): string[] {
  return tokens.filter((t) => /^\d{1,4}$/.test(t));
}

function scoreLaw(law: Law, expanded: string[], intent: string | null): number {
  const sectionText = fieldHaystack(law.section);
  const titleText = fieldHaystack(law.title_bn);
  const keywordsText = fieldHaystack(law.keywords);
  const actText = fieldHaystack(law.act_name);
  const contentText = fieldHaystack(law.content_bn);
  const takeawaysText = fieldHaystack(...(law.rights_takeaways ?? []));

  const sectionNums = extractSectionNumbers(expanded);
  let score = 0;
  let lexicalHits = 0;

  const secHits = countTokenHits(sectionText, expanded);
  const titleHits = countTokenHits(titleText, expanded);
  const kwHits = countTokenHits(keywordsText, expanded);
  const actHits = countTokenHits(actText, expanded);
  const contentHits = countTokenHits(contentText, expanded);
  const takeHits = countTokenHits(takeawaysText, expanded);

  lexicalHits = secHits + titleHits + kwHits + actHits + contentHits + takeHits;

  // Prefer exact section number match when query has a number
  if (sectionNums.length > 0) {
    const sectionHasNum = sectionNums.some((n) => tokenMatches(sectionText, n));
    if (sectionHasNum) {
      score += 12;
    } else {
      // Bare "ধারা"/"section" without matching number: weak only
      score += Math.min(secHits, 1);
    }
  } else {
    score += secHits * 5;
  }

  score += titleHits * 4;
  score += kwHits * 3;
  score += actHits * 2;
  score += contentHits * 1;
  score += takeHits * 2;

  if (intent && law.category && lexicalHits > 0) {
    const boost = INTENT_CATEGORY_BOOST[intent]?.[law.category];
    if (boost) score += boost;
  }

  return score;
}

function scoreFaq(faq: FAQ, expanded: string[], intent: string | null): number {
  const q = fieldHaystack(faq.question_bn);
  const a = fieldHaystack(faq.answer_bn);
  const related = fieldHaystack(faq.related_sections);

  let score = 0;
  const qHits = countTokenHits(q, expanded);
  const rHits = countTokenHits(related, expanded);
  const aHits = countTokenHits(a, expanded);
  const lexicalHits = qHits + rHits + aHits;

  score += qHits * 4;
  score += rHits * 3;
  score += aHits * 2;

  if (intent && lexicalHits > 0) {
    const boost = INTENT_FAQ_BOOST[intent]?.[faq.category];
    if (boost) score += boost;
  }

  return score;
}

export function rankCorpus(
  expanded: string[],
  laws: Law[],
  faqs: FAQ[],
  intent: string | null
): RetrievalResult {
  const scoredLaws: ScoredLaw[] = laws
    .map((law) => ({ law, score: scoreLaw(law, expanded, intent) }))
    .filter((s) => s.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const scoredFaqs: ScoredFAQ[] = faqs
    .map((faq) => ({ faq, score: scoreFaq(faq, expanded, intent) }))
    .filter((s) => s.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const topScore = scoredLaws[0]?.score ?? 0;
  const confidence: 'high' | 'low' =
    topScore >= HIGH_CONFIDENCE_THRESHOLD ? 'high' : 'low';

  return { laws: scoredLaws, faqs: scoredFaqs, confidence };
}
