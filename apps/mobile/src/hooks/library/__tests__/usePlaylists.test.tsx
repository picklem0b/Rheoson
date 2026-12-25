import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createQueryClient } from '@/api/query/query.client';
import { DataServicesProvider } from '@/data/provider/DataServicesProvider';
import { createDataServices, type DataServices } from '@/data/services/data.services';
import { FeedCache } from '@/db/cache/feed.cache';
import { createMemoryKeyValueStore } from '@/db/__tests__/memoryKvStore';
import { openTestDatabase, type TestDb } from '@/db/__tests__/sqliteTestDb';
import {
  useAddTrackToPlaylist,
  useCreatePlaylist,
  useSavedPlaylists,
  useSaveQueueAsPlaylist,
} from '@/hooks/library/usePlaylists';
import type { GeneratedTrack } from '@/types/library/library.types';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => true),
  },
}));

const TRACK: GeneratedTrack = {
  name: 'Song A',
  artist: 'Artist A',
  artworkUrl: 'https://example.com/a.jpg',
  url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  album: 'Album A',
  durationMs: 213000,
};

function createWrapper(services: DataServices, queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <DataServicesProvider services={services}>{children}</DataServicesProvider>
      </QueryClientProvider>
    );
  };
}

describe('saved playlist hooks', () => {
  let testDb: TestDb;
  let services: DataServices;
  let queryClient: QueryClient;
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(async () => {
    testDb = await openTestDatabase();
    services = createDataServices({
      openDatabase: async () => testDb.db,
      feedCache: new FeedCache(createMemoryKeyValueStore()),
    });
    queryClient = createQueryClient({ retry: false, gcTime: Infinity });
    wrapper = createWrapper(services, queryClient);
  });

  afterEach(() => {
    queryClient.clear();
    testDb.close();
  });

  it('creates a playlist, adds a track, and reports duplicates', async () => {
    const { result } = await renderHook(
      () => ({
        saved: useSavedPlaylists(),
        add: useAddTrackToPlaylist(),
        create: useCreatePlaylist(),
      }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.saved.isSuccess).toBe(true));
    expect(result.current.saved.data).toEqual([]);

    let createdId = 0;
    await act(async () => {
      const created = await result.current.create.mutateAsync('Road trip');
      createdId = created.id;
    });
    await waitFor(() =>
      expect(result.current.saved.data?.map((playlist) => playlist.title)).toEqual([
        'Road trip',
      ]),
    );

    await act(async () => {
      const added = await result.current.add.mutateAsync({
        playlistId: createdId,
        track: TRACK,
      });
      expect(added).toEqual({ added: true, playlistTitle: 'Road trip' });
    });
    await waitFor(() =>
      expect(
        result.current.saved.data?.find((playlist) => playlist.id === createdId)
          ?.tracks,
      ).toEqual([expect.objectContaining(TRACK)]),
    );

    await act(async () => {
      const duplicate = await result.current.add.mutateAsync({
        playlistId: createdId,
        track: TRACK,
      });
      expect(duplicate).toEqual({ added: false, playlistTitle: 'Road trip' });
    });

    await act(async () => {
      const missing = await result.current.add.mutateAsync({
        playlistId: 999999,
        track: TRACK,
      });
      expect(missing.added).toBe(false);
      expect(missing.playlistTitle).toBe('playlist');
    });
  });

  it('saves the queue as a custom playlist in order', async () => {
    const secondTrack = { ...TRACK, name: 'Song B', url: 'https://www.youtube.com/watch?v=abc12345678' };
    const { result } = await renderHook(
      () => ({
        saved: useSavedPlaylists(),
        save: useSaveQueueAsPlaylist(),
      }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.saved.isSuccess).toBe(true));

    let createdId = 0;
    await act(async () => {
      const created = await result.current.save.mutateAsync({
        title: 'Queue Mix',
        tracks: [TRACK, secondTrack],
      });
      createdId = created.id;
      expect(created.title).toBe('Queue Mix');
      expect(created.subtitle).toBe('Saved from queue');
      expect(created.mode).toBe('custom');
    });
    await waitFor(() => {
      const playlist = result.current.saved.data?.find(
        (item) => item.id === createdId,
      );
      expect(playlist?.tracks.map((track) => track.name)).toEqual([
        'Song A',
        'Song B',
      ]);
    });
  });
});
