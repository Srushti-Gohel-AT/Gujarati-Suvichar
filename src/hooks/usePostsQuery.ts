import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchPosts, type QuotePost } from '../api/posts';
import { useFavoriteActions } from '../context/FavoritesContext';

export type PostsQueryStatus = 'loading' | 'success' | 'error';

export type PostsQueryResult = {
  posts: QuotePost[];
  status: PostsQueryStatus;
  error: string | null;
  refreshing: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  refetch: () => void;
  loadMore: () => void;
};

type SessionPostsCache = {
  posts: QuotePost[];
  page: number;
  totalPages: number;
};

/** In-memory only — keeps Home/category lists stable until pull-to-refresh or cold start. */
const postsSessionCache = new Map<string, SessionPostsCache>();

function cacheKey(categoryId: string | number): string {
  return String(categoryId);
}

function readCache(categoryId: string | number): SessionPostsCache | undefined {
  return postsSessionCache.get(cacheKey(categoryId));
}

function writeCache(
  categoryId: string | number,
  value: SessionPostsCache,
): void {
  postsSessionCache.set(cacheKey(categoryId), value);
}

/**
 * Loads paginated posts for a category/subcategory id from getPost.php.
 * Session-cached: remounts reuse the last list; network refresh only on refetch().
 */
export function usePostsQuery(
  categoryId: string | number | null | undefined,
  enabled = true,
): PostsQueryResult {
  const { syncFavoritesFromServer, clearEngagementDeltas } =
    useFavoriteActions();
  const syncRef = useRef(syncFavoritesFromServer);
  syncRef.current = syncFavoritesFromServer;
  const clearEngagementRef = useRef(clearEngagementDeltas);
  clearEngagementRef.current = clearEngagementDeltas;

  const initialCache =
    enabled && categoryId != null ? readCache(categoryId) : undefined;

  const [posts, setPosts] = useState<QuotePost[]>(
    () => initialCache?.posts ?? [],
  );
  const [status, setStatus] = useState<PostsQueryStatus>(() =>
    initialCache
      ? 'success'
      : enabled && categoryId != null
        ? 'loading'
        : 'success',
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
    if (!enabled || categoryId == null) {
      return;
    }

    let cancelled = false;
    const cached = readCache(categoryId);

    // Remount / tab return: keep the same list until the user pulls to refresh.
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
        const result = await fetchPosts({ categoryId, page: 1 });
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
        setError(err instanceof Error ? err.message : 'Failed to load posts');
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
      activeCategoryId == null ||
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
        const result = await fetchPosts({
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
