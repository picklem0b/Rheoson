import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createQueryClient } from '@/api/query/query.client';
import { queryKeys } from '@/api/query/query.keys';
import { DataServicesProvider } from '@/data/provider/DataServicesProvider';
import { createDataServices, type DataServices } from '@/data/services/data.services';
import { FeedCache } from '@/db/cache/feed.cache';
import { useLikedSongs } from '@/hooks/library/useLikedSongs';
import { useSetTrackLiked } from '@/hooks/library/useSetTrackLiked';
import type { GeneratedTrack } from '@/types/library/library.types';

import { createMemoryKeyValueStore } from '@/db/__tests__/memoryKvStore';
import { openTestDatabase, type TestDb } from '@/db/__tests__/sqliteTestDb';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => true),
  },
}));

const TRACK_A: GeneratedTrack = {
  name: 'Song A',
  artist: 'Artist A',
  artworkUrl: 'https://example.com/a.jpg',
  url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  album: 'Album A',
  trackNumber: null,
  discNumber: null,
  albumArtist: null,
  durationMs: 213000,
  lrcUri: null,
};

const TRACK_B: GeneratedTrack = {
  name: 'Song B',
  artist: 'Artist B',
  artworkUrl: null,
  url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa',
  album: null,
  trackNumber: null,
  discNumber: null,
  albumArtist: null,
  durationMs: null,
  lrcUri: null,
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

describe('liked songs hooks', () => {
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

  it('loads, likes, dedupes, and unlikes tracks in SQLite', async () => {
    const { result } = await renderHook(
      () => ({ liked: useLikedSongs(), setLiked: useSetTrackLiked() }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.liked.isSuccess).toBe(true));
    expect(result.current.liked.data).toEqual([]);

    await act(async () => {
      result.current.setLiked.mutate({ track: TRACK_A, liked: true });
    });
    await waitFor(() => expect(result.current.liked.data).toEqual([TRACK_A]));
    const repos = await services.repositories();
    expect((await repos.playlists.getLikedSongs())?.tracks).toEqual([TRACK_A]);

    await act(async () => {
      result.current.setLiked.mutate({ track: TRACK_B, liked: true });
    });
    await waitFor(() => expect(result.current.liked.data).toEqual([TRACK_A, TRACK_B]));
    expect((await repos.playlists.getLikedSongs())?.tracks).toEqual([TRACK_A, TRACK_B]);

    await act(async () => {
      result.current.setLiked.mutate({ track: TRACK_B, liked: true });
    });
    await waitFor(() => expect(result.current.setLiked.isSuccess).toBe(true));
    expect(result.current.liked.data).toEqual([TRACK_A, TRACK_B]);
    expect((await repos.playlists.getLikedSongs())?.tracks).toEqual([TRACK_A, TRACK_B]);

    await act(async () => {
      result.current.setLiked.mutate({ track: TRACK_A, liked: false });
    });
    await waitFor(() => expect(result.current.liked.data).toEqual([TRACK_B]));
    expect((await repos.playlists.getLikedSongs())?.tracks).toEqual([TRACK_B]);
  });

  it('reloads stored likes after a remount', async () => {
    const first = await renderHook(
      () => ({ liked: useLikedSongs(), setLiked: useSetTrackLiked() }),
      { wrapper },
    );
    await waitFor(() => expect(first.result.current.liked.isSuccess).toBe(true));
    await act(async () => {
      first.result.current.setLiked.mutate({ track: TRACK_A, liked: true });
    });
    await waitFor(() => expect(first.result.current.setLiked.isSuccess).toBe(true));
    await first.unmount();

    const freshClient = createQueryClient({ retry: false, gcTime: Infinity });
    const freshWrapper = createWrapper(services, freshClient);
    const second = await renderHook(() => useLikedSongs(), { wrapper: freshWrapper });
    await waitFor(() => expect(second.result.current.isSuccess).toBe(true));
    expect(second.result.current.data).toEqual([TRACK_A]);
    freshClient.clear();
  });

  it('rolls back optimistic likes and unlikes after mutation failures', async () => {
    const pendingRejects: ((error: Error) => void)[] = [];
    const failing = createDataServices({
      openDatabase: () =>
        new Promise((_resolve, reject) => {
          pendingRejects.push(reject);
        }),
      feedCache: new FeedCache(createMemoryKeyValueStore()),
    });
    const rejectPending = async () => {
      const rejects = pendingRejects.splice(0);
      await act(async () => {
        for (const reject of rejects) {
          reject(new Error('disk full'));
        }
      });
    };
    const failingClient = createQueryClient({ retry: false, gcTime: Infinity });
    failingClient.setQueryData(queryKeys.likedSongs(), [TRACK_A]);
    const { result } = await renderHook(() => useSetTrackLiked(), {
      wrapper: createWrapper(failing, failingClient),
    });

    await act(async () => {
      result.current.mutate({ track: TRACK_B, liked: true });
    });
    await waitFor(() =>
      expect(failingClient.getQueryData(queryKeys.likedSongs())).toEqual([TRACK_A, TRACK_B]),
    );
    await rejectPending();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('disk full');
    expect(failingClient.getQueryData(queryKeys.likedSongs())).toEqual([TRACK_A]);

    failingClient.setQueryData(queryKeys.likedSongs(), [TRACK_A, TRACK_B]);
    await act(async () => {
      result.current.mutate({ track: TRACK_B, liked: false });
    });
    await waitFor(() => expect(result.current.isError).toBe(false));
    expect(failingClient.getQueryData(queryKeys.likedSongs())).toEqual([TRACK_A]);
    await rejectPending();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(failingClient.getQueryData(queryKeys.likedSongs())).toEqual([TRACK_A, TRACK_B]);
    failingClient.clear();
  });

  it('handles failures without existing cached likes', async () => {
    const failing = createDataServices({
      openDatabase: async () => {
        throw new Error('disk full');
      },
      feedCache: new FeedCache(createMemoryKeyValueStore()),
    });
    const failingClient = createQueryClient({ retry: false, gcTime: Infinity });
    const { result } = await renderHook(() => useSetTrackLiked(), {
      wrapper: createWrapper(failing, failingClient),
    });

    await act(async () => {
      result.current.mutate({ track: TRACK_A, liked: true });
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(failingClient.getQueryData(queryKeys.likedSongs())).toBeUndefined();

    const errorClient = createQueryClient({ retry: false, gcTime: Infinity });
    const liked = await renderHook(() => useLikedSongs(), {
      wrapper: createWrapper(failing, errorClient),
    });
    await waitFor(() => expect(liked.result.current.isError).toBe(true));
    expect(liked.result.current.error?.message).toBe('disk full');
    failingClient.clear();
    errorClient.clear();
  });
});
