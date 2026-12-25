/**
 * Loads the home feed with offline first-paint support.
 * Serves the cached page when the network fails or returns an empty feed.
 * A good remote page replaces the cache; results stay fresh for 5 minutes.
 */
import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/api/query/query.keys';
import { useDataServices } from '@/data/provider/DataServicesProvider';
import type { HomePage } from '@/types/music/music.types';

export const HOME_FEED_STALE_TIME_MS = 5 * 60_000;

export interface HomeFeedResult {
  page: HomePage;
  savedAtMillis: number | null;
  fromCache: boolean;
}

/** An empty response should not overwrite the last good cached feed. */
function hasHomeContent(page: HomePage): boolean {
  return page.shelves.length > 0 || page.chips.length > 0;
}

export function useHomeFeed() {
  const services = useDataServices();

  return useQuery<HomeFeedResult>({
    queryKey: queryKeys.feed.home(),
    staleTime: HOME_FEED_STALE_TIME_MS,
    // Try the network first, then fall back to cache on failure or empty content.
    queryFn: async () => {
      const cached = await services.feedCache.read();
      let remote: HomePage;
      try {
        remote = await services.innerTube.fetchHomePage();
      } catch (error) {
        if (cached) {
          return {
            page: cached.page,
            savedAtMillis: cached.savedAtMillis,
            fromCache: true,
          };
        }
        throw error;
      }
      if (hasHomeContent(remote)) {
        const written = await services.feedCache.write(remote);
        return {
          page: remote,
          savedAtMillis: written?.savedAtMillis ?? null,
          fromCache: false,
        };
      }
      if (cached) {
        return {
          page: cached.page,
          savedAtMillis: cached.savedAtMillis,
          fromCache: true,
        };
      }
      return {
        page: remote,
        savedAtMillis: null,
        fromCache: false,
      };
    },
  });
}
