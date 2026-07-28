import { detectLang } from './detectLang';
import { retrieveRelevant } from './retrieve';
import { RetrievalResult } from './rank';
import { buildGroundedMessages, ChatMessage } from './buildPrompt';
import { composeFallback, AssistantReply, AssistantLang } from './composeFallback';

export async function prepareAssistantQuery(query: string): Promise<{
  retrieval: RetrievalResult;
  lang: AssistantLang;
  messages: ChatMessage[];
  fallback: AssistantReply;
}> {
  const lang = detectLang(query);
  const retrieval = await retrieveRelevant(query);
  const messages = buildGroundedMessages(query, retrieval, lang);
  const fallback = composeFallback(query, retrieval, lang);
  return { retrieval, lang, messages, fallback };
}
