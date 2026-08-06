import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchFeedPosts, type FeedPost } from '../api/feedPosts';
import { useFavoriteActions } from '../context/FavoritesContext';

export type FeedPostsQueryStatus = 'loading' | 'success' | 'error';

export type FeedPostsQueryResult = {
  posts: FeedPost[];
  status: FeedPostsQueryStatus;
  error: string | null;
  refreshing: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  refetch: () => void;
  loadMore: () => void;
};

type SessionFeedCache = {
  posts: FeedPost[];
  page: number;
  totalPages: number;
};

/** In-memory only — keeps Posts feed stable until pull-to-refresh or cold start. */
const feedSessionCache = new Map<string, SessionFeedCache>();

function cacheKey(categoryId?: string | number | null): string {
  return categoryId == null || categoryId === ''
    ? '__all__'
    : String(categoryId);
}

function readCache(
  categoryId?: string | number | null,
): SessionFeedCache | undefined {
  return feedSessionCache.get(cacheKey(categoryId));
}

function writeCache(
  categoryId: string | number | null | undefined,
  value: SessionFeedCache,
): void {
  feedSessionCache.set(cacheKey(categoryId), value);
}

/**
 * Loads paginated image posts from getFeedPost.php.
 * Pass `categoryId` to filter; omit for the full Posts-tab feed.
 * Session-cached: remounts reuse the last list; network refresh only on refetch().
 */
export function useFeedPostsQuery(
  categoryId?: string | number | null,
  enabled = true,
): FeedPostsQueryResult {
  const { syncFavoritesFromServer, clearEngagementDeltas } =
    useFavoriteActions();
  const syncRef = useRef(syncFavoritesFromServer);
  syncRef.current = syncFavoritesFromServer;
  const clearEngagementRef = useRef(clearEngagementDeltas);
  clearEngagementRef.current = clearEngagementDeltas;

  const initialCache = enabled ? readCache(categoryId) : undefined;

  const [posts, setPosts] = useState<FeedPost[]>(
    () => initialCache?.posts ?? [],
  );
  const [status, setStatus] = useState<FeedPostsQueryStatus>(() =>
    initialCache ? 'success' : enabled ? 'loading' : 'success',
  );
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(() => initialCache?.page ?? 1);
  const [totalPages, setTotalPages] = useState(
    () => initialCache?.totalPages ?? 1,
  );
  // 0 = passive (use session cache). Bumped by refetch() for intentional network refresh.
  const [requestId, setRequestId] = useState(0);

  const loadingMoreRef = useRef(false);
  const categoryIdRef = useRef(categoryId);

  useEffect(() => {
    categoryIdRef.current = categoryId;
  }, [categoryId]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;
    const cached = readCache(categoryId);

    if (cached && requestId === 0) {
      setPosts(cached.posts);
      setPage(cached.page);
      setTotalPages(cached.totalPages);
      setStatus('success');
      setError(null);
      syncRef.current(cached.posts);
      return;
    }

    const keepShowing = cached != null && cached.posts.length > 0;
    if (!keepShowing) {
      setPosts([]);
      setPage(1);
      setTotalPages(1);
    }

    (async () => {
      if (keepShowing) {
        setRefreshing(true);
      } else {
        setStatus('loading');
      }
      setError(null);

      try {
        const result = await fetchFeedPosts({ categoryId, page: 1 });
        if (cancelled) {
          return;
        }
        writeCache(categoryId, {
          posts: result.posts,
          page: result.currentPage,
          totalPages: result.totalPages,
        });
        setPosts(result.posts);
        syncRef.current(result.posts);
        clearEngagementRef.current(result.posts.map(post => post.id));
        setPage(result.currentPage);
        setTotalPages(result.totalPages);
        setStatus('success');
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (!keepShowing) {
          setPosts([]);
          setStatus('error');
        }
        setError(
          err instanceof Error ? err.message : 'Failed to load feed posts',
        );
      } finally {
        if (!cancelled) {
          setRefreshing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [categoryId, enabled, requestId]);

  const refetch = useCallback(() => {
    setRequestId(prev => prev + 1);
  }, []);

  const loadMore = useCallback(() => {
    const activeCategoryId = categoryIdRef.current;
    if (
      !enabled ||
      status !== 'success' ||
      loadingMoreRef.current ||
      page >= totalPages
    ) {
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);

    (async () => {
      try {
        const nextPage = page + 1;
        const result = await fetchFeedPosts({
          categoryId: activeCategoryId,
          page: nextPage,
        });
        setPosts(prev => {
          const seen = new Set(prev.map(item => item.id));
          const appended = result.posts.filter(item => !seen.has(item.id));
          const nextPosts =
            appended.length > 0 ? [...prev, ...appended] : prev;
          writeCache(activeCategoryId, {
            posts: nextPosts,
            page: result.currentPage,
            totalPages: result.totalPages,
          });
          return nextPosts;
        });
        syncRef.current(result.posts);
        clearEngagementRef.current(result.posts.map(post => post.id));
        setPage(result.currentPage);
        setTotalPages(result.totalPages);
      } catch {
        // Keep existing items; user can scroll again to retry load-more.
      } finally {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    })();
  }, [enabled, page, status, totalPages]);

  return {
    posts,
    status,
    error,
    refreshing,
    loadingMore,
    hasMore: page < totalPages,
    refetch,
    loadMore,
  };
}
