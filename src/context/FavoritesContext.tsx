import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const FAVORITES_KEY = '@favorites/ids';
const COPY_COUNTS_KEY = '@favorites/copyCounts';
const DOWNLOAD_COUNTS_KEY = '@favorites/downloadCounts';
const SHARE_COUNTS_KEY = '@favorites/shareCounts';

type FavoritesContextValue = {
  favoriteIds: ReadonlySet<string>;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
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

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [copyCounts, setCopyCounts] = useState<Record<string, number>>({});
  const [downloadCounts, setDownloadCounts] = useState<Record<string, number>>({});
  const [shareCounts, setShareCounts] = useState<Record<string, number>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [storedIds, storedCopies, storedDownloads, storedShares] =
          await AsyncStorage.multiGet([
            FAVORITES_KEY,
            COPY_COUNTS_KEY,
            DOWNLOAD_COUNTS_KEY,
            SHARE_COUNTS_KEY,
          ]);
        if (storedIds[1]) {
          setIds(new Set(JSON.parse(storedIds[1]) as string[]));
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
        setHydrated(true);
      }
    })();
  }, []);

  const isFavorite = useCallback((id: string) => ids.has(id), [ids]);

  const toggleFavorite = useCallback((id: string) => {
    setIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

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
    (id: string) => bumpCount(COPY_COUNTS_KEY, setCopyCounts, id, 1),
    [bumpCount],
  );

  const decrementCopyCount = useCallback(
    (id: string) => bumpCount(COPY_COUNTS_KEY, setCopyCounts, id, -1),
    [bumpCount],
  );

  const incrementDownloadCount = useCallback(
    (id: string) => bumpCount(DOWNLOAD_COUNTS_KEY, setDownloadCounts, id, 1),
    [bumpCount],
  );

  const decrementDownloadCount = useCallback(
    (id: string) => bumpCount(DOWNLOAD_COUNTS_KEY, setDownloadCounts, id, -1),
    [bumpCount],
  );

  const incrementShareCount = useCallback(
    (id: string) => bumpCount(SHARE_COUNTS_KEY, setShareCounts, id, 1),
    [bumpCount],
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({
      favoriteIds: ids,
      isFavorite,
      toggleFavorite,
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
