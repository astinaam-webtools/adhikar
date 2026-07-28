import { RetrievalResult } from './rank';

export type ChatRole = 'system' | 'user' | 'assistant';
export type ChatMessage = { role: ChatRole; content: string };
export type PromptLang = 'bn' | 'banglish' | 'en';

const SYSTEM_PROMPT = `You are Adhikar, an offline legal helper for Bangladesh citizens.
Use ONLY the CONTEXT provided below. Cite act_name and section exactly as given.
Never invent laws, sections, or case names.
Reply in the user's language (Bengali if bn/banglish, English if en).
Give short practical steps. You are not a lawyer; this is general information only.`;

function formatContext(retrieval: RetrievalResult): string {
  const parts: string[] = [];

  if (retrieval.laws.length > 0) {
    parts.push('LAWS:');
    retrieval.laws.forEach(({ law }, i) => {
      const takeaways =
        law.rights_takeaways && law.rights_takeaways.length > 0
          ? `\nTakeaways: ${law.rights_takeaways.join(' | ')}`
          : '';
      parts.push(
        `[L${i + 1}] ${law.act_name} — ${law.section}\nTitle: ${law.title_bn}\n${law.content_bn}${takeaways}`
      );
    });
  }

  if (retrieval.faqs.length > 0) {
    parts.push('FAQS:');
    retrieval.faqs.forEach(({ faq }, i) => {
      parts.push(
        `[F${i + 1}] Q: ${faq.question_bn}\nA: ${faq.answer_bn}\nRelated: ${faq.related_sections}`
      );
    });
  }

  if (parts.length === 0) {
    parts.push('(No matching laws or FAQs retrieved.)');
  }

  return parts.join('\n\n');
}

export function buildGroundedMessages(
  query: string,
  retrieval: RetrievalResult,
  lang: PromptLang
): ChatMessage[] {
  const replyLang =
    lang === 'en' ? 'English' : 'Bengali (বাংলা)';

  const empty =
    retrieval.laws.length === 0 && retrieval.faqs.length === 0;
  const system = empty
    ? `${SYSTEM_PROMPT}\nCONTEXT is EMPTY. Reply ONLY that you could not find a matching law; ask the user to rephrase or open Legal Corpus. Do not name any statute, section, or case.`
    : SYSTEM_PROMPT;

  const userContent = `CONTEXT:
${formatContext(retrieval)}

CONFIDENCE: ${retrieval.confidence}
USER_LANG: ${lang} (reply in ${replyLang})

USER_QUERY:
${query}`;

  return [
    { role: 'system', content: system },
    { role: 'user', content: userContent },
  ];
}
