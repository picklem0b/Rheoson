/** Autocomplete suggestions for the Search field; blank queries stay disabled. */
import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/api/query/query.keys';
import { useDataServices } from '@/data/provider/DataServicesProvider';

export const SEARCH_SUGGESTIONS_STALE_TIME_MS = 5 * 60_000;

export interface UseSearchSuggestionsOptions {
  enabled?: boolean;
}

export function useSearchSuggestions(
  query: string,
  options: UseSearchSuggestionsOptions = {},
) {
  const services = useDataServices();
  const normalized = query.trim();

  return useQuery<string[]>({
    queryKey: queryKeys.search.suggestions(normalized),
    queryFn: () => services.innerTube.fetchSearchSuggestions(normalized),
    enabled: (options.enabled ?? true) && normalized.length > 0,
    staleTime: SEARCH_SUGGESTIONS_STALE_TIME_MS,
  });
}
