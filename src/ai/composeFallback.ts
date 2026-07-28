import { Law, FAQ } from '../types';
import { RetrievalResult } from './rank';

export type AssistantLang = 'bn' | 'banglish' | 'en';

export type AssistantReply = {
  text: string;
  citations: Law[];
  relatedFaq: FAQ | null;
  usedFallback: boolean;
  confidence: 'high' | 'low';
  detectedLang: AssistantLang;
};

const DISCLAIMER_BN =
  'দ্রষ্টব্য: এটি সাধারণ তথ্য; আনুষ্ঠানিক আইনি পরামর্শ নয়। প্রয়োজনে আইনজীবীর সাথে যোগাযোগ করুন।';
const DISCLAIMER_EN =
  'Note: This is general information, not formal legal advice. Consult a lawyer if needed.';

const LOW_BN =
  'দুঃখিত, আপনার প্রশ্নের সাথে মিলে যাওয়া নির্দিষ্ট আইন খুঁজে পাওয়া যায়নি। আইনি কর্পাস স্ক্রিনে ধারা/অনুচ্ছেদ ব্রাউজ করে দেখুন, অথবা প্রশ্নটি অন্যভাবে লিখুন (যেমন: গ্রেপ্তার, রিমান্ড, মোবাইল তল্লাশি)।';
const LOW_EN =
  'Sorry — I could not find a matching law for your question. Browse the Legal Corpus for sections, or rephrase (e.g. arrest, remand, phone search).';

function replyLang(lang: AssistantLang): 'bn' | 'en' {
  return lang === 'en' ? 'en' : 'bn';
}

function bulletFromContent(content: string, max = 3): string[] {
  return content
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, max);
}

export function composeFallback(
  _query: string,
  retrieval: RetrievalResult,
  lang: AssistantLang
): AssistantReply {
  const outLang = replyLang(lang);
  const relatedFaq = retrieval.faqs[0]?.faq ?? null;
  const disclaimer = outLang === 'bn' ? DISCLAIMER_BN : DISCLAIMER_EN;

  if (retrieval.confidence === 'low' || retrieval.laws.length === 0) {
    return {
      text: `${outLang === 'bn' ? LOW_BN : LOW_EN}\n\n${disclaimer}`,
      citations: [],
      relatedFaq: null,
      usedFallback: true,
      confidence: 'low',
      detectedLang: lang,
    };
  }

  const citations = retrieval.laws.map((s) => s.law);
  const sections: string[] = [];

  if (outLang === 'en') {
    sections.push(
      'Matched Bangladesh legal references (full text is in Bengali in Legal Corpus):'
    );
    for (const { law } of retrieval.laws.slice(0, 3)) {
      sections.push(`• ${law.act_name} — ${law.section}: ${law.title_bn}`);
    }
    if (relatedFaq) {
      sections.push(
        `Related FAQ topic: ${relatedFaq.question_bn}\nOpen প্রশ্নোত্তর / Legal Corpus for the full Bengali answer.`
      );
    }
  } else {
    if (relatedFaq) {
      sections.push(relatedFaq.answer_bn);
    }
    for (const { law } of retrieval.laws.slice(0, 3)) {
      sections.push(`${law.act_name} — ${law.section}`);
      if (law.rights_takeaways && law.rights_takeaways.length > 0) {
        for (const t of law.rights_takeaways.slice(0, 3)) {
          sections.push(`• ${t}`);
        }
      } else {
        for (const line of bulletFromContent(law.content_bn, 2)) {
          sections.push(`• ${line}`);
        }
      }
    }
  }

  const citeLabel = outLang === 'bn' ? 'সূত্র:' : 'Citations:';
  const citeLines = citations.map((l) => `• ${l.act_name} — ${l.section}`);
  sections.push(`${citeLabel}\n${citeLines.join('\n')}`);
  sections.push(disclaimer);

  return {
    text: sections.join('\n\n'),
    citations,
    relatedFaq,
    usedFallback: true,
    confidence: retrieval.confidence,
    detectedLang: lang,
  };
}
