import type { ImageSourcePropType } from 'react-native';
import { API_BASE_URL } from './config';
import { getDeviceId } from '../utils/deviceId';

export type FeedPost = {
  id: string;
  image: ImageSourcePropType;
  /** Same remote image used as action-bar frost fallback (no separate blur URL). */
  blurImage: ImageSourcePropType;
  favoriteCount: number;
  shareCount: number;
  copyCount: number;
  downloadCount: number;
  isFavorite: boolean;
  postTitle?: string;
  categoryId?: string;
  categoryName?: string;
};

type ApiFeedPost = {
  id: string | number;
  imageUrl?: string;
  favoriteCount?: number | string;
  shareCount?: number | string;
  copyCount?: number | string;
  downloadCount?: number | string;
  isFavorite?: boolean | string | number;
  postTitle?: string;
  categoryId?: string | number;
  categoryName?: string;
};

type GetFeedPostResponse = {
  status: number;
  message?: string;
  TotalPage?: number | string;
  CurrentPage?: number | string;
  data?: ApiFeedPost[];
};

export type FetchFeedPostsParams = {
  /** Omit for the full Posts-tab feed. Pass to filter by category. */
  categoryId?: string | number | null;
  page?: number;
  deviceId?: string;
};

export type FetchFeedPostsResult = {
  posts: FeedPost[];
  currentPage: number;
  totalPages: number;
};

const FEED_POSTS_ENDPOINT = `${API_BASE_URL}/getFeedPost.php`;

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

function mapFeedPost(item: ApiFeedPost): FeedPost | null {
  const image = toImageSource(item.imageUrl);
  if (!image) {
    return null;
  }

  return {
    id: String(item.id),
    image,
    blurImage: image,
    favoriteCount: toNumber(item.favoriteCount),
    shareCount: toNumber(item.shareCount),
    copyCount: toNumber(item.copyCount),
    downloadCount: toNumber(item.downloadCount),
    isFavorite: toBoolean(item.isFavorite),
    postTitle: item.postTitle,
    categoryId:
      item.categoryId != null ? String(item.categoryId) : undefined,
    categoryName: item.categoryName,
  };
}

/** Fetches a page of image posts from getFeedPost.php. */
export async function fetchFeedPosts(
  params: FetchFeedPostsParams = {},
): Promise<FetchFeedPostsResult> {
  const page = params.page ?? 1;
  const deviceId = params.deviceId ?? (await getDeviceId());

  const search = new URLSearchParams();
  search.set('page', String(page));
  search.set('deviceId', deviceId);
  if (params.categoryId != null && params.categoryId !== '') {
    search.set('categoryId', String(params.categoryId));
  }

  const url = `${FEED_POSTS_ENDPOINT}?${search.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Feed posts request failed (${response.status})`);
  }

  const payload = (await response.json()) as GetFeedPostResponse;

  // Empty category filters return status 0 + "No data found".
  if (payload.status === 0) {
    return { posts: [], currentPage: page, totalPages: 1 };
  }

  if (payload.status !== 1 || !Array.isArray(payload.data)) {
    throw new Error(payload.message || 'Failed to load feed posts');
  }

  const currentPage = toNumber(payload.CurrentPage, page);
  const totalPages = Math.max(toNumber(payload.TotalPage, currentPage), 1);
  const posts = payload.data
    .map(mapFeedPost)
    .filter((item): item is FeedPost => item != null);

  return {
    posts,
    currentPage,
    totalPages,
  };
}
