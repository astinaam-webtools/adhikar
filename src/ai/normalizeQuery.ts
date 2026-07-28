import { expandTokens } from './lexicon';

const BANGLA_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function mapBanglaDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => BANGLA_DIGITS[d] ?? d);
}

function stripPunctuation(text: string): string {
  // Keep letters, numbers, and combining marks (Bengali kar signs are \p{M})
  return text.replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ');
}

export function normalizeQuery(query: string): {
  raw: string;
  tokens: string[];
  expanded: string[];
} {
  const raw = query;
  let text = query.toLowerCase();
  text = mapBanglaDigits(text);
  text = stripPunctuation(text);
  const tokens = text.split(/\s+/).filter(Boolean);
  const expanded = expandTokens(tokens);
  return { raw, tokens, expanded };
}
