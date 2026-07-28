import { Law } from '../types';

/**
 * Prefer retrieval laws as citations (safer than trusting model-invented sections).
 * If generated text mentions a retrieved law's section or act_name, those are kept first;
 * always return the retrieval list so invented cites are not surfaced alone.
 */
export function validateCitations(generatedText: string, retrievedLaws: Law[]): Law[] {
  if (!retrievedLaws.length) return [];

  const text = generatedText.toLowerCase();
  const mentioned: Law[] = [];
  const rest: Law[] = [];

  for (const law of retrievedLaws) {
    const sectionHit = law.section && text.includes(law.section.toLowerCase());
    const actHit = law.act_name && text.includes(law.act_name.toLowerCase());
    if (sectionHit || actHit) {
      mentioned.push(law);
    } else {
      rest.push(law);
    }
  }

  // Always attach retrieval laws; mentioned first for display preference
  return [...mentioned, ...rest];
}
