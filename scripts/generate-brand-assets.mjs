/**
 * Rasterize Adhikar brand mark into Expo build assets.
 * Source of truth: assets/brand/logo-mark.svg (path `d` attributes are parsed).
 *
 * Usage: npm run assets:generate
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const assetsDir = path.join(root, 'assets');
const brandDir = path.join(assetsDir, 'brand');
const svgPath = path.join(brandDir, 'logo-mark.svg');

const BG = '#090D16';
const MARK_WHITE = '#FFFFFF';

/** Read path `d` values from logo-mark.svg in document order. */
function loadMarkPaths() {
  const svg = fs.readFileSync(svgPath, 'utf8');
  const paths = [...svg.matchAll(/\bd="([^"]+)"/g)].map((m) => m[1]);
  if (paths.length < 3) {
    throw new Error(`Expected ≥3 paths in ${svgPath}, found ${paths.length}`);
  }
  return paths.slice(0, 3);
}

/** Inline SVG with a fixed fill (sharp does not resolve currentColor). */
function markSvg(fill, paths) {
  const [outer, cutout, check] = paths;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" fill="none">
  <path fill="${fill}" d="${outer}"/>
  <path fill="${BG}" d="${cutout}"/>
  <path fill="${fill}" d="${check}"/>
</svg>`;
}

async function renderMark(size, fill, paths) {
  return sharp(Buffer.from(markSvg(fill, paths)))
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

async function writeOpaqueIcon(outPath, canvasSize, markSize, paths) {
  const mark = await renderMark(markSize, MARK_WHITE, paths);
  const offset = Math.round((canvasSize - markSize) / 2);
  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 3,
      background: BG,
    },
  })
    .composite([{ input: mark, left: offset, top: offset }])
    .flatten({ background: BG })
    .removeAlpha()
    .png()
    .toFile(outPath);
  console.log('wrote', path.relative(root, outPath), `(opaque ${canvasSize}², no alpha)`);
}

async function writeTransparentPadded(outPath, canvasSize, markSize, paths) {
  const mark = await renderMark(markSize, MARK_WHITE, paths);
  const offset = Math.round((canvasSize - markSize) / 2);
  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: mark, left: offset, top: offset }])
    .png()
    .toFile(outPath);
  console.log('wrote', path.relative(root, outPath), `(transparent ${canvasSize}², mark ${markSize})`);
}

async function main() {
  if (!fs.existsSync(svgPath)) {
    throw new Error(`Missing source of truth: ${svgPath}`);
  }
  const paths = loadMarkPaths();
  fs.mkdirSync(brandDir, { recursive: true });

  await writeOpaqueIcon(path.join(brandDir, 'logo-master-1024.png'), 1024, 640, paths);
  await writeOpaqueIcon(path.join(assetsDir, 'icon.png'), 1024, 640, paths);
  await writeTransparentPadded(path.join(assetsDir, 'adaptive-icon.png'), 1024, 560, paths);
  await writeTransparentPadded(path.join(assetsDir, 'splash-icon.png'), 1024, 720, paths);
  await writeOpaqueIcon(path.join(assetsDir, 'favicon.png'), 48, 36, paths);

  console.log('source of truth:', path.relative(root, svgPath));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
