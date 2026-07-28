export { LEXICON, expandTokens } from './lexicon';
export { normalizeQuery } from './normalizeQuery';
export { detectLang } from './detectLang';
export { detectIntent } from './intents';
export {
  retrieveRelevant,
  searchLawsSmart,
  rankCorpus,
  type ScoredLaw,
  type ScoredFAQ,
  type RetrievalResult,
} from './retrieve';
export { HIGH_CONFIDENCE_THRESHOLD } from './rank';
export { buildGroundedMessages, type ChatMessage, type ChatRole } from './buildPrompt';
export {
  composeFallback,
  type AssistantReply,
  type AssistantLang,
} from './composeFallback';
export { validateCitations } from './validateCitations';
export { prepareAssistantQuery } from './assistant';
export { askAssistant } from './askAssistant';
export { askAssistant } from './askAssistant';
export {
  isSlmNativeAvailable,
  initSlmRuntime,
  useAdhikarLLM,
  type SlmHandle,
  type SlmMessage,
} from './slm';
