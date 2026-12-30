/**
 * Search hooks for artists, albums, and playlists.
 * Each tab stays disabled until selected, so opening Search triggers only one
 * request per query.
 */
import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/api/query/query.keys';
import { useDataServices } from '@/data/provider/DataServicesProvider';
import type {
  YouTubeMusicEntity,
  YouTubePlaylistSummary,
} from '@/types/music/music.types';

export const SEARCH_ENTITIES_STALE_TIME_MS = 2 * 60_000;
export const DEFAULT_SEARCH_ENTITY_LIMIT = 30;

export interface UseSearchEntitiesOptions {
  limit?: number;
  enabled?: boolean;
}

export function useSearchArtists(
  query: string,
  options: UseSearchEntitiesOptions = {},
) {
  const services = useDataServices();
  const normalized = query.trim();
  const limit = options.limit ?? DEFAULT_SEARCH_ENTITY_LIMIT;

  return useQuery<YouTubeMusicEntity[]>({
    queryKey: queryKeys.search.artists(normalized, limit),
    queryFn: () => services.innerTube.searchArtists(normalized, limit),
    enabled: (options.enabled ?? true) && normalized.length > 0,
    staleTime: SEARCH_ENTITIES_STALE_TIME_MS,
  });
}

export function useSearchAlbums(
  query: string,
  options: UseSearchEntitiesOptions = {},
) {
  const services = useDataServices();
  const normalized = query.trim();
  const limit = options.limit ?? DEFAULT_SEARCH_ENTITY_LIMIT;

  return useQuery<YouTubeMusicEntity[]>({
    queryKey: queryKeys.search.albums(normalized, limit),
    queryFn: () => services.innerTube.searchAlbums(normalized, limit),
    enabled: (options.enabled ?? true) && normalized.length > 0,
    staleTime: SEARCH_ENTITIES_STALE_TIME_MS,
  });
}

export function useSearchPlaylists(
  query: string,
  options: UseSearchEntitiesOptions = {},
) {
  const services = useDataServices();
  const normalized = query.trim();
  const limit = options.limit ?? DEFAULT_SEARCH_ENTITY_LIMIT;

  return useQuery<YouTubePlaylistSummary[]>({
    queryKey: queryKeys.search.playlists(normalized, limit),
    queryFn: () => services.innerTube.searchPlaylists(normalized, limit),
    enabled: (options.enabled ?? true) && normalized.length > 0,
    staleTime: SEARCH_ENTITIES_STALE_TIME_MS,
  });
}
