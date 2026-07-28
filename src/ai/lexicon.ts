/** Synonym groups: Bengali ↔ Banglish ↔ English for offline query expansion. */
export const LEXICON: Record<string, string[]> = {
  arrest: [
    'arrest',
    'arrested',
    'arresting',
    'greftar',
    'greptar',
    'গ্রেপ্তার',
    'গ্রেফতার',
    'আটক',
    'atok',
    'caught',
  ],
  remand: ['remand', 'রিমান্ড', 'rimand', 'police custody'],
  search: [
    'search',
    'talaashi',
    'talashi',
    'তল্লাশি',
    'তল্লাসী',
    'ghata',
    'ঘাটাঘাটি',
  ],
  phone: [
    'phone',
    'mobile',
    'মোবাইল',
    'ফোন',
    'laptop',
    'ল্যাপটপ',
    'device',
    'ডিভাইস',
    'password',
    'পাসওয়ার্ড',
  ],
  badge: [
    'badge',
    'ব্যাজ',
    'identity',
    'পরিচয়',
    'পরিচয়পত্র',
    'namplate',
    'নেমপ্লেট',
  ],
  warrant: [
    'warrant',
    'পরোয়ানা',
    'পরোয়ানা',
    'porowana',
    'poroyana',
    'binaporowana',
  ],
  section: ['section', 'dara', 'ধারা', 'dhara'],
  article: ['article', 'onuched', 'অনুচ্ছেদ', 'onucched'],
  custody: [
    'custody',
    'কাস্টডি',
    'হেফাজত',
    'hefazot',
    'hefazat',
    'lockup',
    'থানা',
    'thana',
  ],
  lawyer: [
    'lawyer',
    'advocate',
    'ainjibi',
    'আইনজীবী',
    'উকিল',
    'ukil',
    'counsel',
  ],
  police: ['police', 'পুলিশ', 'officer', 'অফিসার', 'cop'],
  rights: [
    'rights',
    'right',
    'অধিকার',
    'odhikar',
    'adhikar',
    'surokkha',
    'সুরক্ষা',
  ],
  women: ['women', 'woman', 'নারী', 'nari', 'mohila', 'মহিলা', 'lady'],
  home: ['home', 'house', 'বাসা', 'basha', 'ghor', 'ঘর', 'residence', 'বাড়ি'],
  blast: ['blast', 'ব্লাস্ট', 'guidelines'],
  magistrate: ['magistrate', 'ম্যাজিস্ট্রেট', 'আদালত', 'adalat'],
  torture: ['torture', 'নির্যাতন', 'nirjaton', 'beating', 'মারধর'],
  bail: ['bail', 'জামিন', 'jamin', 'anticipatory'],
};

/** Tokens that must not trigger synonym expansion (too generic / noisy). */
const NO_EXPAND = new Set([
  'check',
  'court',
  'id',
  '15',
  '১৫',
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
]);

const TOKEN_TO_GROUP = new Map<string, string>();
for (const [canonical, synonyms] of Object.entries(LEXICON)) {
  TOKEN_TO_GROUP.set(canonical.toLowerCase(), canonical);
  for (const syn of synonyms) {
    TOKEN_TO_GROUP.set(syn.toLowerCase(), canonical);
  }
}

/** Expand tokens with lexicon synonyms (deduped). Skips ultra-generic tokens. */
export function expandTokens(tokens: string[]): string[] {
  const out = new Set<string>();
  for (const token of tokens) {
    const lower = token.toLowerCase();
    out.add(lower);
    if (NO_EXPAND.has(lower) || /^\d{1,2}$/.test(lower)) continue;
    const group = TOKEN_TO_GROUP.get(lower);
    if (group) {
      out.add(group);
      for (const syn of LEXICON[group]) {
        const s = syn.toLowerCase();
        if (!NO_EXPAND.has(s)) out.add(s);
      }
    }
  }
  return Array.from(out);
}
