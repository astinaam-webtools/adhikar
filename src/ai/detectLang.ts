/** Romanized Bengali / Banglish markers (not plain English synonyms). */
const BANGLISH_MARKERS = new Set([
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
  'hole',
  'korbo',
  'kore',
  'kora',
  'kivabe',
  'kemon',
  'jabo',
  'thakbe',
  'parbe',
  'pare',
  'nai',
  'ache',
  'ami',
  'amar',
  'ki',
  'kisu',
  'hobe',
  'lagbe',
  'dite',
  'chaile',
  'asse',
  'ase',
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

  const hits = tokens.filter((t) => BANGLISH_MARKERS.has(t)).length;
  if (hits >= 1) return 'banglish';
  return 'en';
}
