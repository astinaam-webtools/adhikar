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
  weight: number;
};

const RULES: IntentRule[] = [
  {
    intent: 'women_arrest',
    anyOf: ['নারী', 'women', 'woman', 'nari', 'mohila', 'মহিলা'],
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
    anyOf: ['badge', 'ব্যাজ', 'identity', 'পরিচয়পত্র', 'namplate', 'নেমপ্লেট'],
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
      'arrested',
      'arresting',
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

function hasSearchSignal(set: Set<string>): boolean {
  return (
    set.has('search') ||
    set.has('তল্লাশি') ||
    set.has('talaashi') ||
    set.has('talashi') ||
    set.has('ঘাটাঘাটি')
  );
}

function hasArrestSignal(set: Set<string>): boolean {
  return (
    set.has('arrest') ||
    set.has('গ্রেপ্তার') ||
    set.has('গ্রেফতার') ||
    set.has('greftar') ||
    set.has('atok') ||
    set.has('আটক')
  );
}

/** Match expanded tokens to the strongest intent, or null if none. */
export function detectIntent(expanded: string[]): string | null {
  const set = new Set(expanded.map((t) => t.toLowerCase()));
  let best: { intent: IntentKey; score: number } | null = null;

  for (const rule of RULES) {
    const hits = rule.anyOf.filter((t) => set.has(t.toLowerCase())).length;
    if (hits === 0) continue;

    if (rule.intent === 'women_arrest' && !hasArrestSignal(set) && !hasSearchSignal(set)) {
      continue;
    }

    // Score once per matched rule (do not multiply by synonym hit count)
    let score = rule.weight + Math.min(hits, 2);

    if (
      (rule.intent === 'phone_search' || rule.intent === 'home_search') &&
      hasSearchSignal(set)
    ) {
      score += 6;
    }
    if (rule.intent === 'women_arrest' && (hasArrestSignal(set) || hasSearchSignal(set))) {
      score += 8;
    }

    if (!best || score > best.score) {
      best = { intent: rule.intent, score };
    }
  }

  return best ? best.intent : null;
}
