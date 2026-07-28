import { Law } from '../types';
import { getAllLaws, getAllFAQ, searchLaws } from '../db';
import { normalizeQuery } from './normalizeQuery';
import { detectIntent } from './intents';
import { rankCorpus, RetrievalResult, ScoredLaw, ScoredFAQ } from './rank';

export type { ScoredLaw, ScoredFAQ, RetrievalResult };
export { rankCorpus };

export async function retrieveRelevant(query: string): Promise<RetrievalResult> {
  const { expanded } = normalizeQuery(query);
  const intent = detectIntent(expanded);
  const [laws, faqs] = await Promise.all([getAllLaws(), getAllFAQ()]);
  return rankCorpus(expanded, laws, faqs, intent);
}

/** Merge scored retrieval with DB searchLaws; dedupe by id. For LegalCorpusScreen. */
export async function searchLawsSmart(query: string): Promise<Law[]> {
  const trimmed = query.trim();
  if (!trimmed) return getAllLaws();

  const [retrieval, dbHits] = await Promise.all([
    retrieveRelevant(trimmed),
    searchLaws(trimmed),
  ]);

  const byId = new Map<string, Law>();
  for (const { law } of retrieval.laws) {
    byId.set(law.id, law);
  }
  for (const law of dbHits) {
    if (!byId.has(law.id)) byId.set(law.id, law);
  }
  return Array.from(byId.values());
}
