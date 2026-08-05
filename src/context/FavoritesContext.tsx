import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { addFavoritePost, removeFavoritePost } from '../api/favoritePosts';
import { addCopyCount, addDownloadCount, addShareCount } from '../api/postCounts';

const FAVORITES_KEY = '@favorites/ids';
const COPY_COUNTS_KEY = '@favorites/copyCounts';
const DOWNLOAD_COUNTS_KEY = '@favorites/downloadCounts';
const SHARE_COUNTS_KEY = '@favorites/shareCounts';

type ServerFavoriteItem = { id: string; isFavorite: boolean };

type FavoritesContextValue = {
  favoriteIds: ReadonlySet<string>;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  /** Align local favorite ids with `isFavorite` from getPost (per deviceId). */
  syncFavoritesFromServer: (
    items: ReadonlyArray<ServerFavoriteItem>,
  ) => void;
  copyCounts: Readonly<Record<string, number>>;
  incrementCopyCount: (id: string) => void;
  decrementCopyCount: (id: string) => void;
  downloadCounts: Readonly<Record<string, number>>;
  incrementDownloadCount: (id: string) => void;
  decrementDownloadCount: (id: string) => void;
  shareCounts: Readonly<Record<string, number>>;
  incrementShareCount: (id: string) => void;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function applyServerFavorites(
  prev: Set<string>,
  items: ReadonlyArray<ServerFavoriteItem>,
): Set<string> {
  const next = new Set(prev);
  let changed = false;
  for (const item of items) {
    if (item.isFavorite) {
      if (!next.has(item.id)) {
        next.add(item.id);
        changed = true;
      }
    } else if (next.has(item.id)) {
      next.delete(item.id);
      changed = true;
    }
  }
  return changed ? next : prev;
}

function mergePendingSync(
  pending: ServerFavoriteItem[] | null,
  items: ReadonlyArray<ServerFavoriteItem>,
): ServerFavoriteItem[] {
  const map = new Map((pending ?? []).map(item => [item.id, item]));
  for (const item of items) {
    map.set(item.id, item);
  }
  return [...map.values()];
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [copyCounts, setCopyCounts] = useState<Record<string, number>>({});
  const [downloadCounts, setDownloadCounts] = useState<Record<string, number>>(
    {},
  );
  const [shareCounts, setShareCounts] = useState<Record<string, number>>({});
  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);
  const pendingServerSyncRef = useRef<ServerFavoriteItem[] | null>(null);

  useEffect(() => {
    (async () => {
      let storedIds: string[] | null = null;
      try {
        const [idsEntry, storedCopies, storedDownloads, storedShares] =
          await AsyncStorage.multiGet([
            FAVORITES_KEY,
            COPY_COUNTS_KEY,
            DOWNLOAD_COUNTS_KEY,
            SHARE_COUNTS_KEY,
          ]);
        if (idsEntry[1]) {
          storedIds = JSON.parse(idsEntry[1]) as string[];
        }
        if (storedCopies[1]) {
          setCopyCounts(JSON.parse(storedCopies[1]) as Record<string, number>);
        }
        if (storedDownloads[1]) {
          setDownloadCounts(
            JSON.parse(storedDownloads[1]) as Record<string, number>,
          );
        }
        if (storedShares[1]) {
          setShareCounts(
            JSON.parse(storedShares[1]) as Record<string, number>,
          );
        }
      } catch {
        // Storage unavailable -- start empty.
      } finally {
        const pending = pendingServerSyncRef.current;
        pendingServerSyncRef.current = null;
        setIds(prev => {
          const base = storedIds ? new Set(storedIds) : prev;
          return pending ? applyServerFavorites(base, pending) : base;
        });
        hydratedRef.current = true;
        setHydrated(true);
      }
    })();
  }, []);

  const isFavorite = useCallback((id: string) => ids.has(id), [ids]);

  const toggleFavorite = useCallback((id: string) => {
    let willFavorite = false;
    setIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        willFavorite = false;
      } else {
        next.add(id);
        willFavorite = true;
      }
      return next;
    });

    const mutation = willFavorite
      ? addFavoritePost(id)
      : removeFavoritePost(id);

    void mutation.catch(() => {
      // Roll back optimistic toggle if the server rejects the write.
      setIds(prev => {
        const next = new Set(prev);
        if (willFavorite) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    });
  }, []);

  const syncFavoritesFromServer = useCallback(
    (items: ReadonlyArray<ServerFavoriteItem>) => {
      if (items.length === 0) {
        return;
      }
      // Avoid racing AsyncStorage hydrate — queue until local ids are loaded.
      if (!hydratedRef.current) {
        pendingServerSyncRef.current = mergePendingSync(
          pendingServerSyncRef.current,
          items,
        );
        return;
      }
      setIds(prev => applyServerFavorites(prev, items));
    },
    [],
  );

  // Persist favorites after paint so like/unlike UI isn't blocked by storage.
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify([...ids])).catch(
      () => {},
    );
  }, [ids, hydrated]);

  const bumpCount = useCallback(
    (
      key: string,
      setCounts: typeof setCopyCounts,
      id: string,
      delta: number,
    ) => {
      setCounts(prev => {
        const nextVal = Math.max(0, (prev[id] ?? 0) + delta);
        const next = { ...prev };
        if (nextVal === 0) {
          delete next[id];
        } else {
          next[id] = nextVal;
        }
        AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [],
  );

  const incrementCopyCount = useCallback(
    (id: string) => {
      bumpCount(COPY_COUNTS_KEY, setCopyCounts, id, 1);
      void addCopyCount(id).catch(() => {
        // Keep optimistic UI; server can catch up on next fetch.
      });
    },
    [bumpCount],
  );

  const decrementCopyCount = useCallback(
    (id: string) => bumpCount(COPY_COUNTS_KEY, setCopyCounts, id, -1),
    [bumpCount],
  );

  const incrementDownloadCount = useCallback(
    (id: string) => {
      bumpCount(DOWNLOAD_COUNTS_KEY, setDownloadCounts, id, 1);
      void addDownloadCount(id).catch(() => {
        // Keep optimistic UI; server can catch up on next fetch.
      });
    },
    [bumpCount],
  );

  const decrementDownloadCount = useCallback(
    (id: string) => bumpCount(DOWNLOAD_COUNTS_KEY, setDownloadCounts, id, -1),
    [bumpCount],
  );

  const incrementShareCount = useCallback(
    (id: string) => {
      bumpCount(SHARE_COUNTS_KEY, setShareCounts, id, 1);
      void addShareCount(id).catch(() => {
        // Keep optimistic UI; server can catch up on next fetch.
      });
    },
    [bumpCount],
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({
      favoriteIds: ids,
      isFavorite,
      toggleFavorite,
      syncFavoritesFromServer,
      copyCounts,
      incrementCopyCount,
      decrementCopyCount,
      downloadCounts,
      incrementDownloadCount,
      decrementDownloadCount,
      shareCounts,
      incrementShareCount,
    }),
    [
      ids,
      isFavorite,
      toggleFavorite,
      syncFavoritesFromServer,
      copyCounts,
      incrementCopyCount,
      decrementCopyCount,
      downloadCounts,
      incrementDownloadCount,
      decrementDownloadCount,
      shareCounts,
      incrementShareCount,
    ],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error('useFavorites must be used within FavoritesProvider');
  }
  return ctx;
}
