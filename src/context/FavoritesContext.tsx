import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { addFavoritePost, removeFavoritePost } from '../api/favoritePosts';
import { addCopyCount, addDownloadCount, addShareCount } from '../api/postCounts';

const FAVORITES_KEY = '@favorites/ids';
/** @deprecated Cleared on launch — engagement counts come from the server. */
const COPY_COUNTS_KEY = '@favorites/copyCounts';
/** @deprecated Cleared on launch — engagement counts come from the server. */
const DOWNLOAD_COUNTS_KEY = '@favorites/downloadCounts';
/** @deprecated Cleared on launch — engagement counts come from the server. */
const SHARE_COUNTS_KEY = '@favorites/shareCounts';

type ServerFavoriteItem = { id: string; isFavorite: boolean };

export type FavoriteItemSnapshot = {
  isFavorite: boolean;
  copyCount: number;
  downloadCount: number;
  shareCount: number;
};

type FavoritesActions = {
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  /** Align local favorite ids with `isFavorite` from getPost (per deviceId). */
  syncFavoritesFromServer: (
    items: ReadonlyArray<ServerFavoriteItem>,
  ) => void;
  /**
   * Drop optimistic copy/download/share deltas for posts that just loaded
   * from the network (server counts are authoritative).
   */
  clearEngagementDeltas: (ids: ReadonlyArray<string>) => void;
  incrementCopyCount: (id: string) => void;
  decrementCopyCount: (id: string) => void;
  incrementDownloadCount: (id: string) => void;
  decrementDownloadCount: (id: string) => void;
  incrementShareCount: (id: string) => void;
};

/** @deprecated Prefer useFavoriteActions + useFavoriteItem for list cards. */
type FavoritesContextValue = FavoritesActions & {
  favoriteIds: ReadonlySet<string>;
  copyCounts: Readonly<Record<string, number>>;
  downloadCounts: Readonly<Record<string, number>>;
  shareCounts: Readonly<Record<string, number>>;
};

type StoreSnapshot = {
  ids: ReadonlySet<string>;
  copyCounts: Readonly<Record<string, number>>;
  downloadCounts: Readonly<Record<string, number>>;
  shareCounts: Readonly<Record<string, number>>;
};

const EMPTY_ITEM: FavoriteItemSnapshot = {
  isFavorite: false,
  copyCount: 0,
  downloadCount: 0,
  shareCount: 0,
};

const FavoritesActionsContext = createContext<FavoritesActions | null>(null);
const FavoritesStoreContext = createContext<FavoritesStore | null>(null);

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

function bumpRecord(
  prev: Record<string, number>,
  id: string,
  delta: number,
): Record<string, number> {
  const nextVal = Math.max(0, (prev[id] ?? 0) + delta);
  const next = { ...prev };
  if (nextVal === 0) {
    delete next[id];
  } else {
    next[id] = nextVal;
  }
  return next;
}

type FavoritesStore = {
  getSnapshot: () => StoreSnapshot;
  getItemSnapshot: (id: string) => FavoriteItemSnapshot;
  isFavorite: (id: string) => boolean;
  subscribe: (listener: () => void) => () => void;
  subscribeItem: (id: string, listener: () => void) => () => void;
  setIds: (
    updater: (prev: Set<string>) => Set<string>,
    changedIds?: Iterable<string>,
  ) => void;
  replaceHydratedIds: (next: Set<string>) => void;
  bumpCopyCount: (id: string, delta: number) => void;
  bumpDownloadCount: (id: string, delta: number) => void;
  bumpShareCount: (id: string, delta: number) => void;
  clearEngagementDeltas: (ids: ReadonlyArray<string>) => void;
  hydrateCounts: (
    copies: Record<string, number>,
    downloads: Record<string, number>,
    shares: Record<string, number>,
  ) => void;
};

function createFavoritesStore(): FavoritesStore {
  let ids = new Set<string>();
  let copyCounts: Record<string, number> = {};
  let downloadCounts: Record<string, number> = {};
  let shareCounts: Record<string, number> = {};
  let snapshot: StoreSnapshot = {
    ids,
    copyCounts,
    downloadCounts,
    shareCounts,
  };
  const globalListeners = new Set<() => void>();
  const idListeners = new Map<string, Set<() => void>>();
  const itemSnapshots = new Map<string, FavoriteItemSnapshot>();

  const rebuildSnapshot = () => {
    snapshot = { ids, copyCounts, downloadCounts, shareCounts };
  };

  const itemSnapshotFor = (id: string): FavoriteItemSnapshot => {
    const next: FavoriteItemSnapshot = {
      isFavorite: ids.has(id),
      copyCount: copyCounts[id] ?? 0,
      downloadCount: downloadCounts[id] ?? 0,
      shareCount: shareCounts[id] ?? 0,
    };
    const prev = itemSnapshots.get(id);
    if (
      prev &&
      prev.isFavorite === next.isFavorite &&
      prev.copyCount === next.copyCount &&
      prev.downloadCount === next.downloadCount &&
      prev.shareCount === next.shareCount
    ) {
      return prev;
    }
    itemSnapshots.set(id, next);
    return next;
  };

  const emit = (changedIds?: Iterable<string>) => {
    rebuildSnapshot();
    globalListeners.forEach(listener => listener());
    if (!changedIds) {
      idListeners.forEach(listeners => {
        listeners.forEach(listener => listener());
      });
      return;
    }
    for (const id of changedIds) {
      itemSnapshots.delete(id);
      const listeners = idListeners.get(id);
      listeners?.forEach(listener => listener());
    }
  };

  return {
    getSnapshot: () => snapshot,
    getItemSnapshot: (id: string) => itemSnapshotFor(id),
    isFavorite: (id: string) => ids.has(id),
    subscribe: (listener: () => void) => {
      globalListeners.add(listener);
      return () => {
        globalListeners.delete(listener);
      };
    },
    subscribeItem: (id: string, listener: () => void) => {
      let listeners = idListeners.get(id);
      if (!listeners) {
        listeners = new Set();
        idListeners.set(id, listeners);
      }
      listeners.add(listener);
      return () => {
        listeners!.delete(listener);
        if (listeners!.size === 0) {
          idListeners.delete(id);
          itemSnapshots.delete(id);
        }
      };
    },
    setIds: (updater, changedIds) => {
      const next = updater(ids);
      if (next === ids) {
        return;
      }
      ids = next;
      emit(changedIds);
    },
    replaceHydratedIds: next => {
      ids = next;
      emit();
    },
    bumpCopyCount: (id, delta) => {
      copyCounts = bumpRecord(copyCounts, id, delta);
      emit([id]);
    },
    bumpDownloadCount: (id, delta) => {
      downloadCounts = bumpRecord(downloadCounts, id, delta);
      emit([id]);
    },
    bumpShareCount: (id, delta) => {
      shareCounts = bumpRecord(shareCounts, id, delta);
      emit([id]);
    },
    clearEngagementDeltas: ids => {
      if (ids.length === 0) {
        return;
      }
      let changed = false;
      const nextCopies = { ...copyCounts };
      const nextDownloads = { ...downloadCounts };
      const nextShares = { ...shareCounts };
      for (const id of ids) {
        if (nextCopies[id] != null) {
          delete nextCopies[id];
          changed = true;
        }
        if (nextDownloads[id] != null) {
          delete nextDownloads[id];
          changed = true;
        }
        if (nextShares[id] != null) {
          delete nextShares[id];
          changed = true;
        }
      }
      if (!changed) {
        return;
      }
      copyCounts = nextCopies;
      downloadCounts = nextDownloads;
      shareCounts = nextShares;
      emit(ids);
    },
    hydrateCounts: (copies, downloads, shares) => {
      copyCounts = copies;
      downloadCounts = downloads;
      shareCounts = shares;
      emit();
    },
  };
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<FavoritesStore | null>(null);
  if (storeRef.current == null) {
    storeRef.current = createFavoritesStore();
  }
  const store = storeRef.current;

  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);
  const pendingServerSyncRef = useRef<ServerFavoriteItem[] | null>(null);

  useEffect(() => {
    let storedIds: string[] | null = null;
    (async () => {
      try {
        const idsEntry = await AsyncStorage.getItem(FAVORITES_KEY);
        if (idsEntry) {
          storedIds = JSON.parse(idsEntry) as string[];
        }
        // Drop legacy local engagement deltas — they double-counted after server sync.
        await AsyncStorage.multiRemove([
          COPY_COUNTS_KEY,
          DOWNLOAD_COUNTS_KEY,
          SHARE_COUNTS_KEY,
        ]);
      } catch {
        // Storage unavailable -- start empty.
      } finally {
        const pending = pendingServerSyncRef.current;
        pendingServerSyncRef.current = null;
        const base = storedIds ? new Set(storedIds) : new Set<string>();
        store.replaceHydratedIds(
          pending ? applyServerFavorites(base, pending) : base,
        );
        hydratedRef.current = true;
        setHydrated(true);
      }
    })();
  }, [store]);

  const isFavorite = useCallback((id: string) => store.isFavorite(id), [store]);

  const toggleFavorite = useCallback(
    (id: string) => {
      let willFavorite = false;
      store.setIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
          willFavorite = false;
        } else {
          next.add(id);
          willFavorite = true;
        }
        return next;
      }, [id]);

      const mutation = willFavorite
        ? addFavoritePost(id)
        : removeFavoritePost(id);

      void mutation.catch(() => {
        store.setIds(prev => {
          const next = new Set(prev);
          if (willFavorite) {
            next.delete(id);
          } else {
            next.add(id);
          }
          return next;
        }, [id]);
      });
    },
    [store],
  );

  const syncFavoritesFromServer = useCallback(
    (items: ReadonlyArray<ServerFavoriteItem>) => {
      if (items.length === 0) {
        return;
      }
      if (!hydratedRef.current) {
        pendingServerSyncRef.current = mergePendingSync(
          pendingServerSyncRef.current,
          items,
        );
        return;
      }
      store.setIds(
        prev => applyServerFavorites(prev, items),
        items.map(item => item.id),
      );
    },
    [store],
  );

  const clearEngagementDeltas = useCallback(
    (ids: ReadonlyArray<string>) => {
      store.clearEngagementDeltas(ids);
    },
    [store],
  );

  // Persist favorites after paint so like/unlike UI isn't blocked by storage.
  useEffect(() => {
    if (!hydrated) return;
    const persist = () => {
      const { ids } = store.getSnapshot();
      AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify([...ids])).catch(
        () => {},
      );
    };
    persist();
    return store.subscribe(persist);
  }, [hydrated, store]);

  const incrementCopyCount = useCallback(
    (id: string) => {
      store.bumpCopyCount(id, 1);
      void addCopyCount(id).catch(() => {});
    },
    [store],
  );

  const decrementCopyCount = useCallback(
    (id: string) => {
      store.bumpCopyCount(id, -1);
    },
    [store],
  );

  const incrementDownloadCount = useCallback(
    (id: string) => {
      store.bumpDownloadCount(id, 1);
      void addDownloadCount(id).catch(() => {});
    },
    [store],
  );

  const decrementDownloadCount = useCallback(
    (id: string) => {
      store.bumpDownloadCount(id, -1);
    },
    [store],
  );

  const incrementShareCount = useCallback(
    (id: string) => {
      store.bumpShareCount(id, 1);
      void addShareCount(id).catch(() => {});
    },
    [store],
  );

  const actions = useMemo<FavoritesActions>(
    () => ({
      isFavorite,
      toggleFavorite,
      syncFavoritesFromServer,
      clearEngagementDeltas,
      incrementCopyCount,
      decrementCopyCount,
      incrementDownloadCount,
      decrementDownloadCount,
      incrementShareCount,
    }),
    [
      isFavorite,
      toggleFavorite,
      syncFavoritesFromServer,
      clearEngagementDeltas,
      incrementCopyCount,
      decrementCopyCount,
      incrementDownloadCount,
      decrementDownloadCount,
      incrementShareCount,
    ],
  );

  return (
    <FavoritesStoreContext.Provider value={store}>
      <FavoritesActionsContext.Provider value={actions}>
        {children}
      </FavoritesActionsContext.Provider>
    </FavoritesStoreContext.Provider>
  );
}

export function useFavoriteActions(): FavoritesActions {
  const ctx = useContext(FavoritesActionsContext);
  if (!ctx) {
    throw new Error('useFavoriteActions must be used within FavoritesProvider');
  }
  return ctx;
}

/** Subscribe to one post's favorite / local action counts — avoids list-wide re-renders. */
export function useFavoriteItem(id: string): FavoriteItemSnapshot {
  const store = useContext(FavoritesStoreContext);
  if (!store) {
    throw new Error('useFavoriteItem must be used within FavoritesProvider');
  }

  const subscribe = useCallback(
    (onStoreChange: () => void) => store.subscribeItem(id, onStoreChange),
    [store, id],
  );
  const getSnapshot = useCallback(
    () => store.getItemSnapshot(id),
    [store, id],
  );

  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_ITEM);
}

/** Reactive favorite id set — for screens that filter by liked state. */
export function useFavoriteIds(): ReadonlySet<string> {
  const store = useContext(FavoritesStoreContext);
  if (!store) {
    throw new Error('useFavoriteIds must be used within FavoritesProvider');
  }

  return useSyncExternalStore(
    store.subscribe,
    () => store.getSnapshot().ids,
    () => store.getSnapshot().ids,
  );
}

export function useFavorites(): FavoritesContextValue {
  const actions = useFavoriteActions();
  const store = useContext(FavoritesStoreContext);
  if (!store) {
    throw new Error('useFavorites must be used within FavoritesProvider');
  }

  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  return useMemo(
    () => ({
      ...actions,
      favoriteIds: snapshot.ids,
      copyCounts: snapshot.copyCounts,
      downloadCounts: snapshot.downloadCounts,
      shareCounts: snapshot.shareCounts,
    }),
    [actions, snapshot],
  );
}
