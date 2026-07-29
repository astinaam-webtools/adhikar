export const GEMMA4_E2B = {
  id: 'gemma-4-E2B-it',
  filename: 'gemma-4-E2B-it.litertlm',
  url: 'https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm/resolve/main/gemma-4-E2B-it.litertlm',
  approxBytes: 2_590_000_000,
  label: 'Gemma 4 E2B',
  minRamGb: 4,
} as const;

export type LiteRtCatalogEntry = typeof GEMMA4_E2B;
