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

/**
 * Loads paginated posts for a category/subcategory id from getPost.php.
 */
export function usePostsQuery(
  categoryId: string | number | null | undefined,
  enabled = true,
): PostsQueryResult {
  const { syncFavoritesFromServer } = useFavoriteActions();
  const [posts, setPosts] = useState<QuotePost[]>([]);
  const [status, setStatus] = useState<PostsQueryStatus>('loading');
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
    setStatus(enabled && categoryId != null ? 'loading' : 'success');
    setError(null);
  }, [categoryId, enabled]);

  useEffect(() => {
    if (!enabled || categoryId == null) {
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
        const result = await fetchPosts({ categoryId, page: 1 });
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
  }, [categoryId, enabled, requestId, syncFavoritesFromServer]);

  const refetch = useCallback(() => {
    setRequestId(prev => prev + 1);
  }, []);

  const loadMore = useCallback(() => {
    if (
      !enabled ||
      categoryId == null ||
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
        const result = await fetchPosts({ categoryId, page: nextPage });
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
