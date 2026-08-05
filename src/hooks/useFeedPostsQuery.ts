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

/**
 * Loads paginated image posts from getFeedPost.php.
 * Pass `categoryId` to filter; omit for the full Posts-tab feed.
 */
export function useFeedPostsQuery(
  categoryId?: string | number | null,
  enabled = true,
): FeedPostsQueryResult {
  const { syncFavoritesFromServer } = useFavoriteActions();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [status, setStatus] = useState<FeedPostsQueryStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [requestId, setRequestId] = useState(0);

  const loadingMoreRef = useRef(false);
  const hasPostsRef = useRef(false);

  useEffect(() => {
    hasPostsRef.current = false;
    setPosts([]);
    setPage(1);
    setTotalPages(1);
    setStatus(enabled ? 'loading' : 'success');
    setError(null);
  }, [categoryId, enabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;

    (async () => {
      const isRefresh = hasPostsRef.current;
      if (isRefresh) {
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
        hasPostsRef.current = result.posts.length > 0;
        setPosts(result.posts);
        syncFavoritesFromServer(result.posts);
        setPage(result.currentPage);
        setTotalPages(result.totalPages);
        setStatus('success');
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (!hasPostsRef.current) {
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
  }, [categoryId, enabled, requestId, syncFavoritesFromServer]);

  const refetch = useCallback(() => {
    setRequestId(prev => prev + 1);
  }, []);

  const loadMore = useCallback(() => {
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
        const result = await fetchFeedPosts({ categoryId, page: nextPage });
        setPosts(prev => {
          const seen = new Set(prev.map(item => item.id));
          const appended = result.posts.filter(item => !seen.has(item.id));
          return appended.length > 0 ? [...prev, ...appended] : prev;
        });
        syncFavoritesFromServer(result.posts);
        setPage(result.currentPage);
        setTotalPages(result.totalPages);
      } catch {
        // Keep existing items; user can scroll again to retry load-more.
      } finally {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    })();
  }, [
    categoryId,
    enabled,
    page,
    status,
    totalPages,
    syncFavoritesFromServer,
  ]);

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
