export type SlmMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export type SlmHandle = {
  isReady: boolean;
  isGenerating: boolean;
  downloadProgress: number;
  error: string | null;
  response: string;
  preventLoad: boolean;
  setPreventLoad: (v: boolean) => void;
  generate: (messages: SlmMessage[]) => Promise<string | null>;
};

export function isSlmNativeAvailable(): boolean {
  return false;
}

export function initSlmRuntime(): boolean {
  return false;
}

/** Web stub — never call ExecuTorch. */
export function useAdhikarLLM(_options?: { preventLoad?: boolean }) {
  return {
    isReady: false,
    isGenerating: false,
    downloadProgress: 0,
    error: null as string | null,
    response: '',
    generate: async () => null as string | null,
  };
}
