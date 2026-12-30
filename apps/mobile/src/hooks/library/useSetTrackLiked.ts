/**
 * Optimistic like/unlike mutation for a track.
 * Updates the liked-songs cache immediately, restores the previous list on
 * failure, and invalidates all liked queries after the write settles.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/api/query/query.keys';
import { useDataServices } from '@/data/provider/DataServicesProvider';
import { sameSongAs } from '@/lib/track/track.identity';
import type { GeneratedTrack } from '@/types/library/library.types';

export interface SetTrackLikedVariables {
  track: GeneratedTrack;
  liked: boolean;
}

interface SetTrackLikedContext {
  previous: GeneratedTrack[] | undefined;
}

export function useSetTrackLiked() {
  const services = useDataServices();
  const queryClient = useQueryClient();

  return useMutation<GeneratedTrack[], Error, SetTrackLikedVariables, SetTrackLikedContext>({
    mutationFn: async ({ track, liked }) => {
      const repositories = await services.repositories();
      if (liked) {
        const playlist = await repositories.playlists.likeTrack(track);
        return playlist.tracks;
      }
      await repositories.playlists.unlikeTrack(track);
      const playlist = await repositories.playlists.getLikedSongs();
      return playlist?.tracks ?? [];
    },
    onMutate: async ({ track, liked }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.likedSongs() });
      const previous = queryClient.getQueryData<GeneratedTrack[]>(queryKeys.likedSongs());
      if (previous) {
        const alreadyLiked = previous.some((existing) => sameSongAs(existing, track));
        const next = liked
          ? alreadyLiked
            ? previous
            : [...previous, track]
          : previous.filter((existing) => !sameSongAs(existing, track));
        queryClient.setQueryData(queryKeys.likedSongs(), next);
      }
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKeys.likedSongs(), context.previous);
      }
    },
    onSuccess: (tracks) => {
      queryClient.setQueryData(queryKeys.likedSongs(), tracks);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.liked() });
    },
  });
}
