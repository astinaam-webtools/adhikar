import { Platform } from 'react-native';
import type { ChatMessage } from '../buildPrompt';
import { getLocalModelPath, isModelDownloaded } from './download';

type LiteRtPreferredBackend = 'default' | 'gpu' | 'cpu';
type LiteRtLoadOptions = {
  maxTokens?: number;
  topK?: number;
  temperature?: number;
  preferredBackend?: LiteRtPreferredBackend;
};

type LiteRtModule = {
  isLiteRtAvailable: () => Promise<boolean>;
  loadLiteRtModel: (modelPath: string, options?: LiteRtLoadOptions) => Promise<unknown>;
  generateLiteRtResponse: (prompt: string) => Promise<string>;
  unloadLiteRtModel: () => Promise<void>;
};

export type LiteRtRuntimeOptions = Pick<
  LiteRtLoadOptions,
  'maxTokens' | 'topK' | 'temperature' | 'preferredBackend'
>;

const DEFAULT_LOAD_OPTIONS: Required<LiteRtRuntimeOptions> = {
  maxTokens: 1024,
  topK: 40,
  temperature: 0.4,
  preferredBackend: 'cpu',
};

let litertMod: LiteRtModule | null = null;
let nativeLoadAttempted = false;
let modelLoaded = false;
let loadedModelPath: string | null = null;

function getLiteRtModule(): LiteRtModule | null {
  if (nativeLoadAttempted) return litertMod;
  nativeLoadAttempted = true;

  if (Platform.OS === 'web') {
    litertMod = null;
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    litertMod = require('expo-litert-lm') as LiteRtModule;
  } catch (e) {
    console.warn('[litert] expo-litert-lm unavailable:', e);
    litertMod = null;
  }
  return litertMod;
}

/** Strip file:// prefix for native load paths. */
function toNativeModelPath(uriOrPath: string): string {
  if (uriOrPath.startsWith('file://')) {
    return decodeURIComponent(uriOrPath.replace(/^file:\/\//, ''));
  }
  return uriOrPath;
}

function flattenMessages(messages: Pick<ChatMessage, 'role' | 'content'>[]): string {
  const systemParts = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content.trim())
    .filter(Boolean);

  const turns = messages.filter((m) => m.role !== 'system');
  const parts: string[] = [];

  if (systemParts.length > 0) {
    parts.push(systemParts.join('\n\n'));
  }

  for (const msg of turns) {
    if (msg.role === 'user') {
      parts.push(`User: ${msg.content.trim()}`);
    } else if (msg.role === 'assistant') {
      parts.push(`Assistant: ${msg.content.trim()}`);
    }
  }

  parts.push('Assistant:');
  return parts.join('\n\n');
}

export async function probeLiteRt(): Promise<boolean> {
  const mod = getLiteRtModule();
  if (!mod) return false;
  try {
    return await mod.isLiteRtAvailable();
  } catch (e) {
    console.warn('[litert] probeLiteRt failed:', e);
    return false;
  }
}

export function isLiteRtModelLoaded(): boolean {
  return modelLoaded;
}

export async function ensureModelLoaded(
  options?: LiteRtRuntimeOptions
): Promise<boolean> {
  if (modelLoaded) return true;

  const mod = getLiteRtModule();
  if (!mod) return false;

  if (!(await probeLiteRt())) return false;
  if (!(await isModelDownloaded())) return false;

  const loadOptions = { ...DEFAULT_LOAD_OPTIONS, ...options };
  const modelPath = toNativeModelPath(getLocalModelPath());

  try {
    await mod.loadLiteRtModel(modelPath, loadOptions);
    modelLoaded = true;
    loadedModelPath = modelPath;
    return true;
  } catch (e) {
    console.warn('[litert] ensureModelLoaded failed:', e);
    modelLoaded = false;
    loadedModelPath = null;
    return false;
  }
}

export async function generateFromMessages(
  messages: Pick<ChatMessage, 'role' | 'content'>[]
): Promise<string | null> {
  const mod = getLiteRtModule();
  if (!mod || !modelLoaded) return null;

  const prompt = flattenMessages(messages);
  if (!prompt.trim()) return null;

  try {
    const text = await mod.generateLiteRtResponse(prompt);
    const trimmed = text?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : null;
  } catch (e) {
    console.warn('[litert] generateFromMessages failed:', e);
    return null;
  }
}

export async function unload(): Promise<void> {
  const mod = getLiteRtModule();
  if (!mod || !modelLoaded) {
    modelLoaded = false;
    loadedModelPath = null;
    return;
  }

  try {
    await mod.unloadLiteRtModel();
  } catch (e) {
    console.warn('[litert] unload failed:', e);
  } finally {
    modelLoaded = false;
    loadedModelPath = null;
  }
}

export function getLoadedModelPath(): string | null {
  return loadedModelPath;
}
