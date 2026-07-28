import { Paths, Directory, File } from 'expo-file-system';

const evidenceDir = new Directory(Paths.document, 'evidence');

/**
 * Ensure evidence directory exists under app documents
 */
function ensureEvidenceDirExists(): void {
  if (!evidenceDir.exists) {
    evidenceDir.create({ intermediates: true, idempotent: true });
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
    ensureEvidenceDirExists();
    const filename = `evidence_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${extension}`;
    const destination = new File(evidenceDir, filename);
    const source = new File(tempUri);

    source.copy(destination);

    if (!destination.exists) {
      throw new Error('Failed to copy media file to durable evidence storage');
    }

    return destination.uri;
  } catch (error) {
    console.error('Error saving media to durable storage:', error);
    throw error;
  }
}

/**
 * Delete a media file from durable storage when its associated log is deleted
 */
export async function deleteDurableMedia(uri: string | null | undefined): Promise<void> {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch (error) {
    console.error('Error deleting durable media:', error);
  }
}
