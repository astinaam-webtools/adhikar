import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../buildPrompt';
import { GEMMA4_E2B } from './catalog';
import {
  downloadModel,
  isModelDownloaded,
  deleteModel,
} from './download';
import {
  ensureModelLoaded,
  generateFromMessages,
  isLiteRtModelLoaded,
  probeLiteRt,
  unload,
} from './runtime';
import { setModelDownloaded } from '../../utils/storage';

export type LiteRtSession = {
  /** Native LiteRT module present and device capable (API 31+). */
  capable: boolean;
  probing: boolean;
  downloading: boolean;
  downloadProgress: number;
  ready: boolean;
  error: string | null;
  modelLabel: string;
  approxSizeLabel: string;
  startDownload: () => void;
  generate: (messages: ChatMessage[]) => Promise<string | null>;
  resetLocalModel: () => Promise<void>;
  syncFromDisk: () => Promise<void>;
};

/**
 * LiteRT / Gemma session for Assistant + ModelSetup.
 * Safe when native module is absent (returns capable=false).
 */
export function useLiteRtSession(options?: {
  /** When true, auto-load if file already on disk. */
  autoLoad?: boolean;
}): LiteRtSession {
  const autoLoad = options?.autoLoad ?? true;
  const [probing, setProbing] = useState(true);
  const [capable, setCapable] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const downloadGen = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setProbing(true);
      const ok = await probeLiteRt();
      if (cancelled) return;
      setCapable(ok);
      if (ok && autoLoad) {
        const onDisk = await isModelDownloaded();
        if (onDisk) {
          const loaded = await ensureModelLoaded();
          if (!cancelled) {
            setReady(loaded);
            if (loaded) await setModelDownloaded(true);
            if (!loaded) setError('মডেল লোড করা যায়নি।');
          }
        }
      }
      if (!cancelled) setProbing(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [autoLoad]);

  const startDownload = useCallback(() => {
    const gen = ++downloadGen.current;
    setError(null);
    setDownloading(true);
    setDownloadProgress(0);
    setReady(false);

    (async () => {
      try {
        await downloadModel((p) => {
          if (downloadGen.current === gen) setDownloadProgress(p);
        });
        if (downloadGen.current !== gen) return;
        setDownloadProgress(1);
        const loaded = await ensureModelLoaded();
        if (downloadGen.current !== gen) return;
        setReady(loaded);
        if (loaded) {
          await setModelDownloaded(true);
        } else {
          setError('ডাউনলোড হয়েছে কিন্তু মডেল লোড ব্যর্থ।');
        }
      } catch (e) {
        console.warn('[litert] download/load failed:', e);
        if (downloadGen.current === gen) {
          setError(e instanceof Error ? e.message : 'ডাউনলোড ব্যর্থ হয়েছে।');
          setReady(false);
        }
      } finally {
        if (downloadGen.current === gen) setDownloading(false);
      }
    })();
  }, []);

  const generate = useCallback(async (messages: ChatMessage[]) => {
    return generateFromMessages(messages);
  }, []);

  const resetLocalModel = useCallback(async () => {
    downloadGen.current += 1;
    await unload();
    await deleteModel();
    setReady(false);
    setDownloadProgress(0);
    setError(null);
  }, []);

  /** Re-read disk + native loaded flag (e.g. after Settings reset). */
  const syncFromDisk = useCallback(async () => {
    const onDisk = await isModelDownloaded();
    if (!onDisk) {
      setReady(false);
      setDownloadProgress(0);
      setError(null);
      return;
    }
    const loaded = isLiteRtModelLoaded() || (await ensureModelLoaded());
    setReady(loaded);
    if (!loaded) setError('মডেল লোড করা যায়নি।');
  }, []);

  const approxGb = (GEMMA4_E2B.approxBytes / (1024 ** 3)).toFixed(1);

  return {
    capable,
    probing,
    downloading,
    downloadProgress,
    ready,
    error,
    modelLabel: GEMMA4_E2B.label,
    approxSizeLabel: `~${approxGb} গিগাবাইট`,
    startDownload,
    generate,
    resetLocalModel,
    syncFromDisk,
  };
}
