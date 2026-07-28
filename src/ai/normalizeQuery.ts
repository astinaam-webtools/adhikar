import { expandTokens } from './lexicon';
import { mapBanglaDigits, splitLettersAndDigits } from './digits';

function stripPunctuation(text: string): string {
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
  text = splitLettersAndDigits(text);
  text = stripPunctuation(text);
  const tokens = text.split(/\s+/).filter(Boolean);
  const expanded = expandTokens(tokens);
  return { raw, tokens, expanded };
}
