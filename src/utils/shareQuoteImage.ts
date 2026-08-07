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
 * Returns whether the share should count toward the share total.
 *
 * Android's chooser can resolve the share promise via two racing native paths:
 * one fires as soon as a target app is picked, the other fires when the chooser
 * activity itself returns. For Gmail / WhatsApp the latter often reports a false
 * "cancelled" even after a successful handoff, so on Android a dismiss still
 * counts. iOS's completion callback is reliable, so a cancel there does not.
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
      // Avoid throwing on Android's false "cancel" after Gmail/WhatsApp.
      failOnCancel: false,
    });
    if (result.dismissedAction) {
      return Platform.OS === 'android';
    }
    return true;
  } catch (error) {
    if (isShareCancelError(error)) {
      return Platform.OS === 'android';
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
