import { useCallback, useEffect, useRef, useState } from 'react';
import { searchPosts, type QuotePost } from '../api/posts';
import { useFavoriteActions } from '../context/FavoritesContext';

export type SearchPostsQueryStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'error';

export type SearchPostsQueryResult = {
  posts: QuotePost[];
  status: SearchPostsQueryStatus;
  error: string | null;
  loadingMore: boolean;
  hasMore: boolean;
  refetch: () => void;
  loadMore: () => void;
};

const DEFAULT_DEBOUNCE_MS = 350;

/**
 * Debounced search against searchPost.php.
 * Empty keyword → idle + empty list (caller shows the category grid).
 */
export function useSearchPostsQuery(
  keyword: string,
  debounceMs = DEFAULT_DEBOUNCE_MS,
): SearchPostsQueryResult {
  const { syncFavoritesFromServer, clearEngagementDeltas } =
    useFavoriteActions();
  const syncRef = useRef(syncFavoritesFromServer);
  syncRef.current = syncFavoritesFromServer;
  const clearEngagementRef = useRef(clearEngagementDeltas);
  clearEngagementRef.current = clearEngagementDeltas;
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [posts, setPosts] = useState<QuotePost[]>([]);
  const [status, setStatus] = useState<SearchPostsQueryStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [requestId, setRequestId] = useState(0);

  const loadingMoreRef = useRef(false);

  useEffect(() => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      setDebouncedKeyword('');
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedKeyword(trimmed);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [keyword, debounceMs]);

  useEffect(() => {
    if (!debouncedKeyword) {
      setPosts([]);
      setPage(1);
      setTotalPages(1);
      setStatus('idle');
      setError(null);
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setError(null);

    (async () => {
      try {
        const result = await searchPosts({
          keyword: debouncedKeyword,
          page: 1,
        });
        if (cancelled) {
          return;
        }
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
        setPosts([]);
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Search failed');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedKeyword, requestId]);

  const refetch = useCallback(() => {
    setRequestId(prev => prev + 1);
  }, []);

  const loadMore = useCallback(() => {
    if (
      !debouncedKeyword ||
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
        const result = await searchPosts({
          keyword: debouncedKeyword,
          page: nextPage,
        });
        setPosts(prev => {
          const seen = new Set(prev.map(item => item.id));
          const appended = result.posts.filter(item => !seen.has(item.id));
          return appended.length > 0 ? [...prev, ...appended] : prev;
        });
        syncRef.current(result.posts);
        clearEngagementRef.current(result.posts.map(post => post.id));
        setPage(result.currentPage);
        setTotalPages(result.totalPages);
      } catch {
        // Keep existing results; scroll again to retry.
      } finally {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    })();
  }, [debouncedKeyword, page, status, totalPages]);

  return {
    posts,
    status,
    error,
    loadingMore,
    hasMore: page < totalPages,
    refetch,
    loadMore,
  };
}
