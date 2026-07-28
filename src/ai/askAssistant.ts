import { prepareAssistantQuery } from './assistant';
import { validateCitations } from './validateCitations';
import { AssistantReply } from './composeFallback';
import { ChatMessage } from './buildPrompt';

/**
 * Retrieve → grounded prompt → optional on-device generate, else template fallback.
 * Citations always come from retrieval (validated), never invented section codes.
 */
export async function askAssistant(
  query: string,
  generate?: (messages: ChatMessage[]) => Promise<string | null>
): Promise<AssistantReply> {
  const { retrieval, messages, fallback } = await prepareAssistantQuery(query);
  const retrievedLaws = retrieval.laws.map((s) => s.law);

  // Low confidence: prefer honest fallback; still attach any retrieval citations
  if (retrieval.confidence === 'low') {
    return {
      ...fallback,
      citations: validateCitations(fallback.text, retrievedLaws),
    };
  }

  if (generate) {
    try {
      const text = await generate(messages);
      if (text && text.trim()) {
        return {
          text: text.trim(),
          citations: validateCitations(text, retrievedLaws),
          relatedFaq: fallback.relatedFaq,
          usedFallback: false,
          confidence: retrieval.confidence,
          detectedLang: fallback.detectedLang,
        };
      }
    } catch (e) {
      console.warn('[askAssistant] generate failed, using fallback:', e);
    }
  }

  return {
    ...fallback,
    citations: validateCitations(fallback.text, retrievedLaws),
  };
}
