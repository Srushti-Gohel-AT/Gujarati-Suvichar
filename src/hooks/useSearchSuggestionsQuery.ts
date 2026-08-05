import { useEffect, useState } from 'react';
import {
  fetchSearchSuggestions,
  type SearchSuggestion,
} from '../api/searchSuggestions';

export type SearchSuggestionsStatus = 'idle' | 'loading' | 'success' | 'error';

export type SearchSuggestionsResult = {
  suggestions: SearchSuggestion[];
  status: SearchSuggestionsStatus;
};

const DEFAULT_DEBOUNCE_MS = 250;

/**
 * Debounced category/subcategory suggestions from searchSuggestion.php.
 */
export function useSearchSuggestionsQuery(
  searchText: string,
  debounceMs = DEFAULT_DEBOUNCE_MS,
): SearchSuggestionsResult {
  const [debouncedText, setDebouncedText] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [status, setStatus] = useState<SearchSuggestionsStatus>('idle');

  useEffect(() => {
    const trimmed = searchText.trim();
    if (!trimmed) {
      setDebouncedText('');
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedText(trimmed);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [searchText, debounceMs]);

  useEffect(() => {
    if (!debouncedText) {
      setSuggestions([]);
      setStatus('idle');
      return;
    }

    let cancelled = false;
    setStatus('loading');

    (async () => {
      try {
        const next = await fetchSearchSuggestions(debouncedText);
        if (cancelled) {
          return;
        }
        setSuggestions(next);
        setStatus('success');
      } catch {
        if (cancelled) {
          return;
        }
        setSuggestions([]);
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedText]);

  return { suggestions, status };
}
