import { API_BASE_URL } from './config';
import { getDeviceId } from '../utils/deviceId';

export type QuotePost = {
  id: string;
  shaayriText: string;
  favoriteCount: number;
  shareCount: number;
  copyCount: number;
  downloadCount: number;
  isFavorite: boolean;
};

/** WordPress "All" category used for the home / popular feed. */
export const ALL_POSTS_CATEGORY_ID = 1;

type ApiPost = {
  id: string | number;
  shaayriText?: string;
  favoriteCount?: number | string;
  shareCount?: number | string;
  copyCount?: number | string;
  downloadCount?: number | string;
  isFavorite?: boolean | string | number;
};

type GetPostResponse = {
  status: number;
  message?: string;
  TotalPage?: number | string;
  CurrentPage?: number | string;
  data?: ApiPost[];
};

export type FetchPostsParams = {
  categoryId: string | number;
  page?: number;
  deviceId?: string;
};

export type FetchPostsResult = {
  posts: QuotePost[];
  currentPage: number;
  totalPages: number;
};

export type SearchPostsParams = {
  keyword: string;
  page?: number;
  deviceId?: string;
};

const POSTS_ENDPOINT = `${API_BASE_URL}/getPost.php`;
const SEARCH_POSTS_ENDPOINT = `${API_BASE_URL}/searchPost.php`;

function toNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

function mapPost(item: ApiPost): QuotePost {
  return {
    id: String(item.id),
    shaayriText: item.shaayriText ?? '',
    favoriteCount: toNumber(item.favoriteCount),
    shareCount: toNumber(item.shareCount),
    copyCount: toNumber(item.copyCount),
    downloadCount: toNumber(item.downloadCount),
    isFavorite: toBoolean(item.isFavorite),
  };
}

function parsePostsPage(
  payload: GetPostResponse,
  page: number,
): FetchPostsResult {
  // Empty search/category filters return status 0 + "No data found".
  if (payload.status === 0) {
    return { posts: [], currentPage: page, totalPages: 1 };
  }

  if (payload.status !== 1 || !Array.isArray(payload.data)) {
    throw new Error(payload.message || 'Failed to load posts');
  }

  const currentPage = toNumber(payload.CurrentPage, page);
  const totalPages = Math.max(toNumber(payload.TotalPage, currentPage), 1);

  return {
    posts: payload.data.map(mapPost),
    currentPage,
    totalPages,
  };
}

/** Fetches a page of posts/quotes from getPost.php. */
export async function fetchPosts(
  params: FetchPostsParams,
): Promise<FetchPostsResult> {
  const page = params.page ?? 1;
  const deviceId = params.deviceId ?? (await getDeviceId());

  const url =
    `${POSTS_ENDPOINT}` +
    `?categoryId=${encodeURIComponent(String(params.categoryId))}` +
    `&deviceId=${encodeURIComponent(deviceId)}` +
    `&page=${encodeURIComponent(String(page))}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Posts request failed (${response.status})`);
  }

  const payload = (await response.json()) as GetPostResponse;
  return parsePostsPage(payload, page);
}

/** Searches quotes via searchPost.php. */
export async function searchPosts(
  params: SearchPostsParams,
): Promise<FetchPostsResult> {
  const keyword = params.keyword.trim();
  const page = params.page ?? 1;

  if (!keyword) {
    return { posts: [], currentPage: 1, totalPages: 1 };
  }

  const deviceId = params.deviceId ?? (await getDeviceId());

  const url =
    `${SEARCH_POSTS_ENDPOINT}` +
    `?keyword=${encodeURIComponent(keyword)}` +
    `&deviceId=${encodeURIComponent(deviceId)}` +
    `&page=${encodeURIComponent(String(page))}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Search request failed (${response.status})`);
  }

  const payload = (await response.json()) as GetPostResponse;
  return parsePostsPage(payload, page);
}
