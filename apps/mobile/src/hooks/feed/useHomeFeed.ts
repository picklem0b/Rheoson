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

function hasHomeContent(page: HomePage): boolean {
  return page.shelves.length > 0 || page.chips.length > 0;
}

export function useHomeFeed() {
  const services = useDataServices();

  return useQuery<HomeFeedResult>({
    queryKey: queryKeys.feed.home(),
    staleTime: HOME_FEED_STALE_TIME_MS,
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
