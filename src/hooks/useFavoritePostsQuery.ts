import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchFavoritePosts,
  type FavoritePostItem,
} from '../api/favoritePosts';
import { useFavoriteActions } from '../context/FavoritesContext';

export type FavoritePostsQueryStatus = 'loading' | 'success' | 'error';

export type FavoritePostsQueryResult = {
  items: FavoritePostItem[];
  status: FavoritePostsQueryStatus;
  error: string | null;
  refetch: () => void;
};

/**
 * Loads favorited quote + feed posts from getFavoritePost.php for this device.
 */
export function useFavoritePostsQuery(
  enabled = true,
): FavoritePostsQueryResult {
  const { syncFavoritesFromServer, clearEngagementDeltas } =
    useFavoriteActions();
  const syncRef = useRef(syncFavoritesFromServer);
  syncRef.current = syncFavoritesFromServer;
  const clearEngagementRef = useRef(clearEngagementDeltas);
  clearEngagementRef.current = clearEngagementDeltas;
  const [items, setItems] = useState<FavoritePostItem[]>([]);
  const [status, setStatus] = useState<FavoritePostsQueryStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(0);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;
    // Keep showing previous favorites while refreshing — avoids count/text flicker.
    if (itemsRef.current.length === 0) {
      setStatus('loading');
    }
    setError(null);

    (async () => {
      try {
        const next = await fetchFavoritePosts();
        if (cancelled) {
          return;
        }
        setItems(next);
        syncRef.current(
          next.map(item => ({
            id: item.data.id,
            isFavorite: true,
          })),
        );
        clearEngagementRef.current(next.map(item => item.data.id));
        setStatus('success');
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (itemsRef.current.length === 0) {
          setItems([]);
          setStatus('error');
        }
        setError(
          err instanceof Error ? err.message : 'Failed to load favorites',
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, requestId]);

  const refetch = useCallback(() => {
    setRequestId(prev => prev + 1);
  }, []);

  return {
    items,
    status,
    error,
    refetch,
  };
}
