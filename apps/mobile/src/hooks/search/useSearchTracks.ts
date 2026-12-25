/**
 * Searches YouTube Music tracks through InnerTube.
 * Blank queries stay disabled. Results remain fresh for 2 minutes.
 */
import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/api/query/query.keys';
import { useDataServices } from '@/data/provider/DataServicesProvider';

export const SEARCH_TRACKS_STALE_TIME_MS = 2 * 60_000;
export const DEFAULT_SEARCH_TRACK_LIMIT = 30;

export interface UseSearchTracksOptions {
  limit?: number;
  enabled?: boolean;
}

export function useSearchTracks(query: string, options: UseSearchTracksOptions = {}) {
  const services = useDataServices();
  const normalized = query.trim();
  const limit = options.limit ?? DEFAULT_SEARCH_TRACK_LIMIT;

  return useQuery({
    queryKey: queryKeys.search.songs(normalized, limit),
    queryFn: () => services.innerTube.searchSongs(normalized, limit),
    enabled: (options.enabled ?? true) && normalized.length > 0,
    staleTime: SEARCH_TRACKS_STALE_TIME_MS,
  });
}
