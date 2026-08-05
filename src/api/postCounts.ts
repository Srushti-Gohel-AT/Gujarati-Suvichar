import { API_BASE_URL } from './config';

type MutationResponse = {
  status: number;
  message?: string;
};

async function postCountMutation(
  endpoint: string,
  postId: string | number,
  actionLabel: string,
): Promise<void> {
  const body = new URLSearchParams();
  body.set('postId', String(postId));

  const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error(`Add ${actionLabel} count failed (${response.status})`);
  }

  const payload = (await response.json()) as MutationResponse;
  if (payload.status !== 1) {
    throw new Error(payload.message || `Failed to add ${actionLabel} count`);
  }
}

/** Increments the server-side share count for a post via addShareCount.php. */
export async function addShareCount(postId: string | number): Promise<void> {
  return postCountMutation('addShareCount.php', postId, 'share');
}

/** Increments the server-side copy count for a post via addCopyCount.php. */
export async function addCopyCount(postId: string | number): Promise<void> {
  return postCountMutation('addCopyCount.php', postId, 'copy');
}

/** Increments the server-side download count for a post via addDownloadCount.php. */
export async function addDownloadCount(postId: string | number): Promise<void> {
  return postCountMutation('addDownloadCount.php', postId, 'download');
}
