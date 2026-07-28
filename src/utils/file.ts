import * as FileSystem from 'expo-file-system';

const EVIDENCE_DIR = `${FileSystem.documentDirectory}evidence/`;

/**
 * Ensure evidence directory exists
 */
async function ensureEvidenceDirExists(): Promise<void> {
  const dirInfo = await FileSystem.getInfoAsync(EVIDENCE_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(EVIDENCE_DIR, { intermediates: true });
  }
}

/**
 * Copy a temporary media file (picker image / voice recording) to permanent app document storage
 */
export async function saveMediaToDurableStorage(
  tempUri: string,
  extension: 'jpg' | 'png' | 'm4a' | 'mp4'
): Promise<string> {
  try {
    await ensureEvidenceDirExists();
    const filename = `evidence_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${extension}`;
    const destinationUri = `${EVIDENCE_DIR}${filename}`;

    await FileSystem.copyAsync({
      from: tempUri,
      to: destinationUri,
    });

    return destinationUri;
  } catch (error) {
    console.error('Error saving media to durable storage:', error);
    return tempUri; // Fallback to original if copy fails
  }
}

/**
 * Delete a media file from durable storage when its associated log is deleted
 */
export async function deleteDurableMedia(uri: string | null | undefined): Promise<void> {
  if (!uri) return;
  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (fileInfo.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
  } catch (error) {
    console.error('Error deleting durable media:', error);
  }
}
