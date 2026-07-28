import { Platform } from 'react-native';
import type { ChatMessage } from './buildPrompt';

export type SlmMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export type SlmHandle = {
  isReady: boolean;
  isGenerating: boolean;
  downloadProgress: number;
  error: string | null;
  response: string;
  generate: (messages: SlmMessage[] | ChatMessage[]) => Promise<string | null>;
};

type UseLLMFn = (props: { model: unknown }) => {
  isReady: boolean;
  isGenerating: boolean;
  downloadProgress: number;
  error: string | null;
  response: string;
  generate: (messages: SlmMessage[]) => Promise<string>;
};

let useLLMFn: UseLLMFn | null = null;
let modelPreset: unknown = null;
let initExecutorchFn: ((config: { resourceFetcher: unknown }) => void) | null = null;
let ExpoResourceFetcherRef: unknown = null;
let packageIsAvailable = false;
let initAttempted = false;
let initSucceeded = false;

try {
  if (Platform.OS !== 'web') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const executorch = require('react-native-executorch');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fetcherMod = require('react-native-executorch-expo-resource-fetcher');
    useLLMFn = executorch.useLLM;
    modelPreset =
      executorch.QWEN2_5_0_5B_QUANTIZED ??
      executorch.QWEN2_5_0_5B ??
      null;
    initExecutorchFn = executorch.initExecutorch;
    ExpoResourceFetcherRef = fetcherMod.ExpoResourceFetcher;
    packageIsAvailable =
      !!useLLMFn &&
      !!modelPreset &&
      !!initExecutorchFn &&
      !!ExpoResourceFetcherRef &&
      executorch.isAvailable !== false;
  }
} catch (e) {
  console.warn('[slm] react-native-executorch unavailable:', e);
  useLLMFn = null;
  modelPreset = null;
  packageIsAvailable = false;
}

/**
 * True when native ExecuTorch modules loaded (not web / Expo Go without native binary).
 */
export function isSlmNativeAvailable(): boolean {
  return packageIsAvailable;
}

/**
 * Call once from App.tsx. Never throws; returns whether init succeeded.
 */
export function initSlmRuntime(): boolean {
  if (initAttempted) return initSucceeded;
  initAttempted = true;

  if (!packageIsAvailable || !initExecutorchFn || !ExpoResourceFetcherRef) {
    initSucceeded = false;
    return false;
  }

  try {
    initExecutorchFn({ resourceFetcher: ExpoResourceFetcherRef });
    initSucceeded = true;
    console.log('[slm] initExecutorch OK');
  } catch (e) {
    console.warn('[slm] initExecutorch failed:', e);
    initSucceeded = false;
  }
  return initSucceeded;
}

const STUB_GENERATE = async (): Promise<string | null> => null;

function useStubSlm(): SlmHandle {
  return {
    isReady: false,
    isGenerating: false,
    downloadProgress: 0,
    error: null,
    response: '',
    generate: STUB_GENERATE,
  };
}

function useNativeSlm(): SlmHandle {
  const llm = useLLMFn!({ model: modelPreset });

  return {
    isReady: !!llm.isReady,
    isGenerating: !!llm.isGenerating,
    downloadProgress: typeof llm.downloadProgress === 'number' ? llm.downloadProgress : 0,
    error: llm.error ?? null,
    response: llm.response ?? '',
    generate: async (messages) => {
      try {
        const result = await llm.generate(messages as SlmMessage[]);
        const text = (result && String(result).trim()) || (llm.response || '').trim();
        return text.length > 0 ? text : null;
      } catch (e) {
        console.warn('[slm] generate failed:', e);
        return null;
      }
    },
  };
}

/**
 * Hook wrapping ExecuTorch useLLM, or a stub when native module is missing.
 * Branch is stable for the process lifetime (module load), so Rules of Hooks hold.
 */
export function useAdhikarLLM(): SlmHandle {
  if (!packageIsAvailable || !useLLMFn || !modelPreset) {
    return useStubSlm();
  }
  return useNativeSlm();
}
