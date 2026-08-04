import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { NativeModules, Platform } from 'react-native';
import Share from 'react-native-share';

/** Share / download attachment name: gujarati-suvichar-{id}.jpeg */
export function quoteImageFileName(id: string): string {
  return `gujarati-suvichar-${id}.jpeg`;
}

function isShareCancelError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return message.includes('User did not share');
}

/**
 * Share a JPEG (base64) under `gujarati-suvichar-{id}.jpeg`.
 * Returns true only when the user completed a share (not when they dismiss the sheet).
 */
export async function shareQuoteImage(
  base64Jpeg: string,
  id: string,
): Promise<boolean> {
  const fileName = quoteImageFileName(id);
  try {
    const result = await Share.open({
      url: `data:image/jpeg;base64,${base64Jpeg}`,
      type: 'image/jpeg',
      filename:
        Platform.OS === 'ios' ? fileName : fileName.replace(/\.jpeg$/i, ''),
      useInternalStorage: true,
      // Resolve with dismissedAction instead of throwing when the sheet is closed.
      failOnCancel: false,
    });
    if (result.dismissedAction || !result.success) {
      return false;
    }
    return true;
  } catch (error) {
    if (isShareCancelError(error)) {
      return false;
    }
    throw error;
  }
}

/**
 * Save a JPEG (base64) to the gallery as `gujarati-suvichar-{id}.jpeg`.
 * Writes a named cache file first so CameraRoll / MediaStore keep the display name.
 */
export async function downloadQuoteImage(
  base64Jpeg: string,
  id: string,
): Promise<void> {
  const fileName = quoteImageFileName(id);
  const path: string = await NativeModules.ImageClipboard.writeBase64Image(
    base64Jpeg,
    fileName,
  );
  const uri = path.startsWith('file://') ? path : `file://${path}`;
  await CameraRoll.saveAsset(uri, { type: 'photo' });
}
