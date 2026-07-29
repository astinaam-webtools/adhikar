import { Platform } from 'react-native';
import type { ChatMessage } from './buildPrompt';

export type SlmMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export type SlmHandle = {
  isReady: boolean;
  isGenerating: boolean;
  downloadProgress: number;
  error: string | null;
  response: string;
  preventLoad: boolean;
  setPreventLoad: (v: boolean) => void;
  generate: (messages: SlmMessage[] | ChatMessage[]) => Promise<string | null>;
};

type UseLLMFn = (props: { model: unknown; preventLoad?: boolean }) => {
  isReady: boolean;
  isGenerating: boolean;
  downloadProgress: number;
  error: unknown;
  response: string;
  generate: (messages: SlmMessage[]) => Promise<string>;
};

let useLLMFn: UseLLMFn | null = null;
let modelPreset: unknown = null;
let initExecutorchFn: ((config: { resourceFetcher: unknown }) => void) | null = null;
let ExpoResourceFetcherRef: unknown = null;
let packageIsAvailable = false;
let nativeLoadAttempted = false;
let initAttempted = false;
let initSucceeded = false;

/** Lazy-load native ExecuTorch — avoids pulling it into the critical launch path. */
function ensureNativeLoaded(): boolean {
  if (nativeLoadAttempted) return packageIsAvailable;
  nativeLoadAttempted = true;

  if (Platform.OS === 'web') {
    packageIsAvailable = false;
    return false;
  }

  try {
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
  } catch (e) {
    console.warn('[slm] react-native-executorch unavailable:', e);
    useLLMFn = null;
    modelPreset = null;
    packageIsAvailable = false;
  }
  return packageIsAvailable;
}

export function isSlmNativeAvailable(): boolean {
  return ensureNativeLoaded();
}

export function initSlmRuntime(): boolean {
  if (initAttempted) return initSucceeded;
  initAttempted = true;

  if (!ensureNativeLoaded() || !initExecutorchFn || !ExpoResourceFetcherRef) {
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

function stringifyError(err: unknown): string | null {
  if (err == null) return null;
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message;
  try {
    const anyErr = err as { message?: string };
    if (anyErr.message) return String(anyErr.message);
  } catch {
    /* ignore */
  }
  return String(err);
}

/**
 * Native ExecuTorch hook. Call ONLY from a component that mounts when
 * `isSlmNativeAvailable()` is true (never branch stub vs native inside one hook).
 */
export function useAdhikarLLM(options?: { preventLoad?: boolean }): Omit<
  Exclude<SlmHandle, never>,
  'preventLoad' | 'setPreventLoad'
> & { rawPreventLoad?: boolean } {
  if (!ensureNativeLoaded() || !useLLMFn || !modelPreset) {
    throw new Error('[slm] useAdhikarLLM requires native ExecuTorch — guard with isSlmNativeAvailable()');
  }
  const preventLoad = options?.preventLoad ?? false;
  const llm = useLLMFn({ model: modelPreset, preventLoad });

  return {
    isReady: !!llm.isReady,
    isGenerating: !!llm.isGenerating,
    downloadProgress: typeof llm.downloadProgress === 'number' ? llm.downloadProgress : 0,
    error: stringifyError(llm.error),
    response: llm.response ?? '',
    generate: async (messages) => {
      try {
        const result = await llm.generate(messages as SlmMessage[]);
        const text = result && String(result).trim();
        return text && text.length > 0 ? text : null;
      } catch (e) {
        console.warn('[slm] generate failed:', e);
        return null;
      }
    },
  };
}
