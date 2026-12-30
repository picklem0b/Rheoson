/**
 * Saved-playlist queries and mutations for Add to Playlist.
 * Writes invalidate playlist and liked roots so every mounted list refreshes.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/api/query/query.keys';
import { useDataServices } from '@/data/provider/DataServicesProvider';
import type {
  GeneratedTrack,
  SavedPlaylist,
} from '@/types/library/library.types';

export function useSavedPlaylists() {
  const services = useDataServices();
  return useQuery<SavedPlaylist[]>({
    queryKey: queryKeys.playlists.saved(),
    queryFn: async () => {
      const repositories = await services.repositories();
      return repositories.playlists.listPlaylists();
    },
  });
}

export interface AddTrackToPlaylistVariables {
  playlistId: number;
  track: GeneratedTrack;
}

export interface AddTrackToPlaylistResult {
  added: boolean;
  playlistTitle: string;
}

export function useAddTrackToPlaylist() {
  const services = useDataServices();
  const queryClient = useQueryClient();

  return useMutation<
    AddTrackToPlaylistResult,
    Error,
    AddTrackToPlaylistVariables
  >({
    mutationFn: async ({ playlistId, track }) => {
      const repositories = await services.repositories();
      const playlist = await repositories.playlists.getPlaylist(playlistId);
      const added = await repositories.playlists.addTrackToPlaylist(
        playlistId,
        track,
      );
      return {
        added,
        playlistTitle: playlist?.title ?? 'playlist',
      };
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.liked() });
    },
  });
}

export interface SaveQueuePlaylistVariables {
  title: string;
  tracks: GeneratedTrack[];
}

export function useSaveQueueAsPlaylist() {
  const services = useDataServices();
  const queryClient = useQueryClient();

  return useMutation<SavedPlaylist, Error, SaveQueuePlaylistVariables>({
    mutationFn: async ({ title, tracks }) => {
      const repositories = await services.repositories();
      return repositories.playlists.savePlaylist({
        title,
        subtitle: 'Saved from queue',
        mode: 'custom',
        tracks,
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.liked() });
    },
  });
}

export function useCreatePlaylist() {
  const services = useDataServices();
  const queryClient = useQueryClient();

  return useMutation<SavedPlaylist, Error, string>({
    mutationFn: async (title) => {
      const repositories = await services.repositories();
      return repositories.playlists.createCustomPlaylist(title);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.playlists.all() });
    },
  });
}
