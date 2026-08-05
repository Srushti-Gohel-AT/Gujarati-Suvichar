import { API_BASE_URL } from './config';

export type SearchSuggestion = {
  id: string;
  categoryName: string;
};

type ApiSuggestion = {
  id: string | number;
  categoryName?: string;
};

type SearchSuggestionResponse = {
  status: number;
  message?: string;
  data?: ApiSuggestion[];
};

const SEARCH_SUGGESTION_ENDPOINT = `${API_BASE_URL}/searchSuggestion.php`;

function mapSuggestion(item: ApiSuggestion): SearchSuggestion | null {
  const name = item.categoryName?.trim();
  if (!name) {
    return null;
  }
  return {
    id: String(item.id),
    categoryName: name,
  };
}

/** Fetches category/subcategory name suggestions for search autocomplete. */
export async function fetchSearchSuggestions(
  searchText: string,
): Promise<SearchSuggestion[]> {
  const trimmed = searchText.trim();
  if (!trimmed) {
    return [];
  }

  const url =
    `${SEARCH_SUGGESTION_ENDPOINT}` +
    `?searchText=${encodeURIComponent(trimmed)}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Search suggestion request failed (${response.status})`);
  }

  const payload = (await response.json()) as SearchSuggestionResponse;

  if (payload.status === 0 || !Array.isArray(payload.data)) {
    return [];
  }

  if (payload.status !== 1) {
    throw new Error(payload.message || 'Failed to load suggestions');
  }

  return payload.data
    .map(mapSuggestion)
    .filter((item): item is SearchSuggestion => item != null);
}
