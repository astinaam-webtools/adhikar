import { Law } from '../types';
import { mapBanglaDigits } from './digits';

/**
 * Prefer retrieval laws as citations. Mention-match uses digit-normalized text.
 * Always return the retrieval list so invented cites are not surfaced alone.
 */
export function validateCitations(generatedText: string, retrievedLaws: Law[]): Law[] {
  if (!retrievedLaws.length) return [];

  const text = mapBanglaDigits(generatedText.toLowerCase());
  const mentioned: Law[] = [];
  const rest: Law[] = [];

  for (const law of retrievedLaws) {
    const sectionNorm = mapBanglaDigits((law.section || '').toLowerCase());
    const actNorm = mapBanglaDigits((law.act_name || '').toLowerCase());
    const sectionNums = sectionNorm.match(/\d+/g) ?? [];
    const sectionHit =
      (sectionNorm && text.includes(sectionNorm)) ||
      sectionNums.some((n) => new RegExp(`(?:^|\\s)${n}(?:\\s|$)`).test(text));
    const actHit = !!actNorm && text.includes(actNorm);
    if (sectionHit || actHit) {
      mentioned.push(law);
    } else {
      rest.push(law);
    }
  }

  return [...mentioned, ...rest];
}
