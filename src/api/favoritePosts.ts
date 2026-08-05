import type { ImageSourcePropType } from 'react-native';
import { API_BASE_URL } from './config';
import type { FeedPost } from './feedPosts';
import type { QuotePost } from './posts';
import { getDeviceId } from '../utils/deviceId';

export type FavoriteQuoteItem = {
  type: 'quote';
  data: QuotePost;
};

export type FavoriteFeedItem = {
  type: 'feed';
  data: FeedPost;
};

export type FavoritePostItem = FavoriteQuoteItem | FavoriteFeedItem;

type ApiFavoritePost = {
  id: string | number;
  shaayriText?: string;
  imageUrl?: string;
  favoriteCount?: number | string;
  shareCount?: number | string;
  copyCount?: number | string;
  downloadCount?: number | string;
  isFavorite?: boolean | string | number;
};

type GetFavoritePostResponse = {
  status: number;
  message?: string;
  data?: ApiFavoritePost[];
};

const FAVORITE_POSTS_ENDPOINT = `${API_BASE_URL}/getFavoritePost.php`;
const ADD_FAVORITE_POST_ENDPOINT = `${API_BASE_URL}/addFavoritePost.php`;
const REMOVE_FAVORITE_POST_ENDPOINT = `${API_BASE_URL}/RemoveFavoritePost.php`;

type MutationResponse = {
  status: number;
  message?: string;
};

function toNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

function toImageSource(url: string | undefined): ImageSourcePropType | null {
  const trimmed = url?.trim();
  if (!trimmed) {
    return null;
  }
  return { uri: encodeURI(trimmed) };
}

function mapFavoritePost(item: ApiFavoritePost): FavoritePostItem | null {
  const id = String(item.id);
  const favoriteCount = toNumber(item.favoriteCount);
  const shareCount = toNumber(item.shareCount);
  const copyCount = toNumber(item.copyCount);
  const downloadCount = toNumber(item.downloadCount);
  const isFavorite = toBoolean(item.isFavorite);
  const image = toImageSource(item.imageUrl);
  const shaayriText = (item.shaayriText ?? '').trim();

  // Image poster favorites (feed) — prefer image when present.
  if (image) {
    return {
      type: 'feed',
      data: {
        id,
        image,
        blurImage: image,
        favoriteCount,
        shareCount,
        copyCount,
        downloadCount,
        isFavorite: true,
      },
    };
  }

  // Text quote favorites.
  if (shaayriText) {
    return {
      type: 'quote',
      data: {
        id,
        shaayriText,
        favoriteCount,
        shareCount,
        copyCount,
        downloadCount,
        isFavorite: true,
      },
    };
  }

  return null;
}

/** Fetches the current device's favorited posts from getFavoritePost.php. */
export async function fetchFavoritePosts(
  deviceId?: string,
): Promise<FavoritePostItem[]> {
  const id = deviceId ?? (await getDeviceId());
  const url =
    `${FAVORITE_POSTS_ENDPOINT}` +
    `?deviceId=${encodeURIComponent(id)}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Favorite posts request failed (${response.status})`);
  }

  const payload = (await response.json()) as GetFavoritePostResponse;

  if (payload.status === 0 || !Array.isArray(payload.data)) {
    return [];
  }

  if (payload.status !== 1) {
    throw new Error(payload.message || 'Failed to load favorite posts');
  }

  return payload.data
    .map(mapFavoritePost)
    .filter((item): item is FavoritePostItem => item != null);
}

/** Adds a post to favorites for this device via addFavoritePost.php. */
export async function addFavoritePost(
  postId: string | number,
  deviceId?: string,
): Promise<void> {
  const id = deviceId ?? (await getDeviceId());
  const body = new URLSearchParams();
  body.set('postId', String(postId));
  body.set('deviceId', id);

  const response = await fetch(ADD_FAVORITE_POST_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error(`Add favorite failed (${response.status})`);
  }

  const payload = (await response.json()) as MutationResponse;
  if (payload.status !== 1) {
    throw new Error(payload.message || 'Failed to add favorite');
  }
}

/** Removes a post from favorites for this device via RemoveFavoritePost.php. */
export async function removeFavoritePost(
  postId: string | number,
  deviceId?: string,
): Promise<void> {
  const id = deviceId ?? (await getDeviceId());
  const body = new URLSearchParams();
  body.set('postId', String(postId));
  body.set('deviceId', id);

  const response = await fetch(REMOVE_FAVORITE_POST_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error(`Remove favorite failed (${response.status})`);
  }

  const payload = (await response.json()) as MutationResponse;
  if (payload.status !== 1) {
    throw new Error(payload.message || 'Failed to remove favorite');
  }
}
