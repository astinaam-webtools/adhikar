import { Law, FAQ } from '../types';

export type ScoredLaw = { law: Law; score: number };
export type ScoredFAQ = { faq: FAQ; score: number };
export type RetrievalResult = {
  laws: ScoredLaw[];
  faqs: ScoredFAQ[];
  confidence: 'high' | 'low';
};

export const HIGH_CONFIDENCE_THRESHOLD = 8;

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

function mapBanglaDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d).toString());
}

function fieldHaystack(...parts: (string | undefined | null)[]): string {
  return mapBanglaDigits(parts.filter(Boolean).join(' ').toLowerCase());
}

function countTokenHits(haystack: string, tokens: string[]): number {
  let hits = 0;
  for (const token of tokens) {
    if (token.length < 2) continue;
    if (haystack.includes(token.toLowerCase())) hits += 1;
  }
  return hits;
}

function scoreLaw(law: Law, expanded: string[], intent: string | null): number {
  const sectionText = fieldHaystack(law.section);
  const titleText = fieldHaystack(law.title_bn);
  const keywordsText = fieldHaystack(law.keywords);
  const actText = fieldHaystack(law.act_name);
  const contentText = fieldHaystack(law.content_bn);
  const takeawaysText = fieldHaystack(...(law.rights_takeaways ?? []));

  let score = 0;
  score += countTokenHits(sectionText, expanded) * 5;
  score += countTokenHits(titleText, expanded) * 4;
  score += countTokenHits(keywordsText, expanded) * 3;
  score += countTokenHits(actText, expanded) * 2;
  score += countTokenHits(contentText, expanded) * 1;
  score += countTokenHits(takeawaysText, expanded) * 2;

  if (intent && law.category) {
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
  score += countTokenHits(q, expanded) * 4;
  score += countTokenHits(related, expanded) * 3;
  score += countTokenHits(a, expanded) * 2;

  if (intent) {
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
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const scoredFaqs: ScoredFAQ[] = faqs
    .map((faq) => ({ faq, score: scoreFaq(faq, expanded, intent) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const topScore = scoredLaws[0]?.score ?? 0;
  const confidence: 'high' | 'low' =
    topScore >= HIGH_CONFIDENCE_THRESHOLD ? 'high' : 'low';

  return { laws: scoredLaws, faqs: scoredFaqs, confidence };
}
