import { NativeModules } from 'react-native';
import { API_BASE_URL } from './config';
import { getDeviceId } from '../utils/deviceId';
import { quoteImageFileName } from '../utils/shareQuoteImage';

const CREATE_EDITED_IMAGE_POST_ENDPOINT = `${API_BASE_URL}/createEditedImagePost.php`;

type MutationResponse = {
  status: number;
  message?: string;
};

export type CreateEditedImagePostParams = {
  postId: string | number;
  /** JPEG as raw base64 (no data: URL prefix). */
  imageBase64: string;
  deviceId?: string;
};

/**
 * Clones the original post as `post_type=edited_image` and uploads the
 * edited JPEG as its featured image via createEditedImagePost.php.
 */
export async function createEditedImagePost(
  params: CreateEditedImagePostParams,
): Promise<void> {
  const deviceId = params.deviceId ?? (await getDeviceId());
  const fileName = quoteImageFileName(String(params.postId));
  const path: string = await NativeModules.ImageClipboard.writeBase64Image(
    params.imageBase64,
    fileName,
  );
  const uri = path.startsWith('file://') ? path : `file://${path}`;

  const formData = new FormData();
  formData.append('postId', String(params.postId));
  formData.append('deviceId', deviceId);
  formData.append('post_type', 'edited_image');
  // React Native multipart file part (uri/type/name), not a web Blob/File.
  formData.append('image', {
    uri,
    type: 'image/jpeg',
    name: fileName,
  } as unknown as Blob);

  const response = await fetch(CREATE_EDITED_IMAGE_POST_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      // Let fetch set multipart boundary — do not set Content-Type manually.
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Create edited image post failed (${response.status})`);
  }

  const payload = (await response.json()) as MutationResponse;
  if (payload.status !== 1) {
    throw new Error(payload.message || 'Failed to create edited image post');
  }
}
