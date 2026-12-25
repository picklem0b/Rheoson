/** Reads the Liked Songs playlist from SQLite through the shared data services. */
import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/api/query/query.keys';
import { useDataServices } from '@/data/provider/DataServicesProvider';
import type { GeneratedTrack } from '@/types/library/library.types';

export function useLikedSongs() {
  const services = useDataServices();

  return useQuery<GeneratedTrack[]>({
    queryKey: queryKeys.likedSongs(),
    queryFn: async () => {
      const repositories = await services.repositories();
      const liked = await repositories.playlists.getLikedSongs();
      return liked?.tracks ?? [];
    },
  });
}
