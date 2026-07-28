/** Strong Romanized Bengali / Banglish markers (not plain English). */
const BANGLISH_STRONG = new Set([
  'greftar',
  'greptar',
  'talaashi',
  'talashi',
  'porowana',
  'poroyana',
  'binaporowana',
  'rimand',
  'ainjibi',
  'ukil',
  'basha',
  'ghor',
  'nari',
  'mohila',
  'thana',
  'hefazot',
  'hefazat',
  'atok',
  'odhikar',
  'adhikar',
  'surokkha',
  'onuched',
  'onucched',
  'dara',
  'dhara',
  'korbo',
  'kivabe',
  'kemon',
  'jabo',
  'thakbe',
  'parbe',
  'lagbe',
  'chaile',
]);

/** Weak particles — need another strong marker or ≥2 weak hits. */
const BANGLISH_WEAK = new Set([
  'hole',
  'kore',
  'kora',
  'nai',
  'ache',
  'ami',
  'amar',
  'ki',
  'kisu',
  'hobe',
  'dite',
  'asse',
  'ase',
  'pare',
]);

const BENGALI_RE = /[\u0980-\u09FF]/;

export function detectLang(query: string): 'bn' | 'banglish' | 'en' {
  if (BENGALI_RE.test(query)) return 'bn';

  const tokens = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return 'en';

  const strong = tokens.filter((t) => BANGLISH_STRONG.has(t)).length;
  const weak = tokens.filter((t) => BANGLISH_WEAK.has(t)).length;
  if (strong >= 1 || weak >= 2) return 'banglish';
  return 'en';
}
