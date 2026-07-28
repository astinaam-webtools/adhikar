export type IntentKey =
  | 'arrest'
  | 'remand'
  | 'phone_search'
  | 'home_search'
  | 'badge_id'
  | 'women_arrest'
  | 'general_rights';

type IntentRule = {
  intent: IntentKey;
  anyOf: string[];
  requireAll?: string[];
  weight: number;
};

const RULES: IntentRule[] = [
  {
    intent: 'women_arrest',
    anyOf: ['নারী', 'women', 'woman', 'nari', 'mohila', 'মহিলা'],
    requireAll: undefined,
    weight: 10,
  },
  {
    intent: 'phone_search',
    anyOf: [
      'phone',
      'mobile',
      'মোবাইল',
      'ফোন',
      'laptop',
      'password',
      'পাসওয়ার্ড',
      'ডিভাইস',
      'device',
    ],
    weight: 9,
  },
  {
    intent: 'home_search',
    anyOf: ['home', 'house', 'বাসা', 'basha', 'ghor', 'ঘর', 'residence', 'বাড়ি'],
    weight: 8,
  },
  {
    intent: 'badge_id',
    anyOf: ['badge', 'ব্যাজ', 'identity', 'পরিচয়পত্র', 'namplate', 'নেমপ্লেট', 'id'],
    weight: 7,
  },
  {
    intent: 'remand',
    anyOf: ['remand', 'রিমান্ড', 'rimand'],
    weight: 9,
  },
  {
    intent: 'arrest',
    anyOf: [
      'arrest',
      'greftar',
      'greptar',
      'গ্রেপ্তার',
      'গ্রেফতার',
      'আটক',
      'atok',
      'warrant',
      'পরোয়ানা',
      'পরোয়ানা',
      'porowana',
    ],
    weight: 8,
  },
  {
    intent: 'general_rights',
    anyOf: [
      'rights',
      'right',
      'অধিকার',
      'odhikar',
      'adhikar',
      'lawyer',
      'আইনজীবী',
      'ainjibi',
      'custody',
      'কাস্টডি',
      'হেফাজত',
      'constitution',
      'সংবিধান',
    ],
    weight: 5,
  },
];

/** Match expanded tokens to the strongest intent, or null if none. */
export function detectIntent(expanded: string[]): string | null {
  const set = new Set(expanded.map((t) => t.toLowerCase()));
  let best: { intent: IntentKey; score: number } | null = null;

  for (const rule of RULES) {
    const hits = rule.anyOf.filter((t) => set.has(t.toLowerCase())).length;
    if (hits === 0) continue;

    // women_arrest needs an arrest/search signal when possible
    if (rule.intent === 'women_arrest') {
      const hasArrestOrSearch =
        set.has('arrest') ||
        set.has('গ্রেপ্তার') ||
        set.has('greftar') ||
        set.has('search') ||
        set.has('তল্লাশি') ||
        set.has('talaashi') ||
        set.has('গ্রেফতার');
      if (!hasArrestOrSearch && hits < 2) {
        // still allow if women + rights-ish query is weak; prefer when co-occurring
      }
    }

    // phone_search / home_search: boost when search-related tokens present
    let score = hits * rule.weight;
    if (
      (rule.intent === 'phone_search' || rule.intent === 'home_search') &&
      (set.has('search') ||
        set.has('তল্লাশি') ||
        set.has('talaashi') ||
        set.has('check') ||
        set.has('ঘাটাঘাটি'))
    ) {
      score += 6;
    }
    if (
      rule.intent === 'women_arrest' &&
      (set.has('arrest') || set.has('গ্রেপ্তার') || set.has('greftar') || set.has('search'))
    ) {
      score += 8;
    }

    if (!best || score > best.score) {
      best = { intent: rule.intent, score };
    }
  }

  return best ? best.intent : null;
}
