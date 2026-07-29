import { Paths, Directory, File } from 'expo-file-system';
import { GEMMA4_E2B } from './catalog';
import { setModelDownloaded } from '../../utils/storage';

const modelsDir = new Directory(Paths.document, 'models');

/** Minimum bytes to treat download as complete (~90% of catalog size). */
const MIN_COMPLETE_BYTES = Math.floor(GEMMA4_E2B.approxBytes * 0.9);

function ensureModelsDirExists(): void {
  if (!modelsDir.exists) {
    modelsDir.create({ intermediates: true, idempotent: true });
  }
}

function getModelFile(): File {
  ensureModelsDirExists();
  return new File(modelsDir, GEMMA4_E2B.filename);
}

/**
 * Absolute filesystem path for the catalog model file.
 */
export function getLocalModelPath(): string {
  return getModelFile().uri;
}

function isFileComplete(file: File): boolean {
  return file.exists && file.size >= MIN_COMPLETE_BYTES;
}

export async function isModelDownloaded(): Promise<boolean> {
  try {
    return isFileComplete(getModelFile());
  } catch (e) {
    console.warn('[litert] isModelDownloaded check failed:', e);
    return false;
  }
}

function reportProgress(
  onProgress: ((fraction: number) => void) | undefined,
  bytesWritten: number,
  totalBytes: number
): void {
  if (!onProgress) return;
  if (totalBytes > 0) {
    onProgress(Math.min(1, bytesWritten / totalBytes));
    return;
  }
  if (GEMMA4_E2B.approxBytes > 0) {
    onProgress(Math.min(0.99, bytesWritten / GEMMA4_E2B.approxBytes));
  }
}

/**
 * Download the catalog model to app document storage.
 * Returns the local file URI when complete.
 */
export async function downloadModel(
  onProgress?: (fraction: number) => void
): Promise<string> {
  ensureModelsDirExists();
  const destination = getModelFile();

  if (isFileComplete(destination)) {
    onProgress?.(1);
    return destination.uri;
  }

  if (destination.exists && destination.size > 0 && destination.size < MIN_COMPLETE_BYTES) {
    destination.delete();
  }

  onProgress?.(0);

  const task = File.createDownloadTask(GEMMA4_E2B.url, destination, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      reportProgress(onProgress, bytesWritten, totalBytes);
    },
  });

  const downloaded = await task.downloadAsync();
  if (!downloaded?.exists) {
    throw new Error('[litert] Model download finished without a file on disk');
  }

  if (!isFileComplete(downloaded)) {
    downloaded.delete();
    throw new Error(
      `[litert] Downloaded model is too small (${downloaded.size} bytes, expected ~${GEMMA4_E2B.approxBytes})`
    );
  }

  onProgress?.(1);
  return downloaded.uri;
}

export async function deleteModel(): Promise<void> {
  try {
    const file = getModelFile();
    if (file.exists) {
      file.delete();
    }
  } catch (e) {
    console.warn('[litert] deleteModel failed:', e);
  } finally {
    await setModelDownloaded(false);
  }
}
