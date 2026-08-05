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
import { Platform } from 'react-native';
import { fetchCategories, type Category } from '../api/categories';
import { prefetchCategoryOverlayImages } from '../utils/categoryOverlayBlur';

type CategoriesStatus = 'loading' | 'success' | 'error';

type CategoriesContextValue = {
  categories: Category[];
  status: CategoriesStatus;
  error: string | null;
  refetch: () => void;
};

const CategoriesContext = createContext<CategoriesContextValue | null>(null);

function collectCategoryImages(categories: Category[]) {
  const sources = [];
  for (const category of categories) {
    sources.push(category.image);
    for (const subcategory of category.subcategory ?? []) {
      sources.push(subcategory.image);
    }
  }
  return sources;
}

export function CategoriesProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState<CategoriesStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [requestId, setRequestId] = useState(0);
  const hasCategoriesRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      // Keep showing the previous list while refreshing so cards (and warmed
      // blur overlays) are not torn down into a sharp flash.
      if (!hasCategoriesRef.current) {
        setStatus('loading');
      }
      setError(null);

      try {
        const next = await fetchCategories();
        if (cancelled) {
          return;
        }
        hasCategoriesRef.current = next.length > 0;
        setCategories(next);
        setStatus('success');

        if (Platform.OS === 'android') {
          prefetchCategoryOverlayImages(collectCategoryImages(next));
        }
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (!hasCategoriesRef.current) {
          setCategories([]);
          setStatus('error');
        }
        setError(
          err instanceof Error ? err.message : 'Failed to load categories',
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const refetch = useCallback(() => {
    setRequestId(prev => prev + 1);
  }, []);

  const value = useMemo(
    (): CategoriesContextValue => ({
      categories,
      status,
      error,
      refetch,
    }),
    [categories, status, error, refetch],
  );

  return (
    <CategoriesContext.Provider value={value}>
      {children}
    </CategoriesContext.Provider>
  );
}

export function useCategories(): CategoriesContextValue {
  const value = useContext(CategoriesContext);
  if (!value) {
    throw new Error('useCategories must be used within CategoriesProvider');
  }
  return value;
}
