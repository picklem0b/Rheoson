import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { InnerTubeClient } from '@/api/innertube/innertube.client';
import { createQueryClient } from '@/api/query/query.client';
import { DataServicesProvider } from '@/data/provider/DataServicesProvider';
import { createDataServices } from '@/data/services/data.services';
import { FeedCache } from '@/db/cache/feed.cache';
import { createMemoryKeyValueStore } from '@/db/__tests__/memoryKvStore';
import {
  DEFAULT_SEARCH_TRACK_LIMIT,
  SEARCH_TRACKS_STALE_TIME_MS,
  useSearchTracks,
} from '@/hooks/search/useSearchTracks';
import type { YouTubeMusicTrack } from '@/types/music/music.types';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => true),
  },
}));

const TRACKS_A: YouTubeMusicTrack[] = [
  { videoId: 'dQw4w9WgXcQ', title: 'Never Gonna Give You Up', artist: 'Rick Astley' },
];
const TRACKS_B: YouTubeMusicTrack[] = [
  { videoId: 'aaaaaaaaaaa', title: 'Daft Punk Song', artist: 'Daft Punk' },
];
const TRACKS_C: YouTubeMusicTrack[] = [
  { videoId: 'bbbbbbbbbbb', title: 'Limited Song', artist: 'Artist' },
];

function setup() {
  const searchSongs = jest.fn<Promise<YouTubeMusicTrack[]>, [string, number]>();
  const innerTube = {
    fetchHomePage: jest.fn(),
    searchSongs,
  } as unknown as InnerTubeClient;
  const services = createDataServices({
    innerTube,
    feedCache: new FeedCache(createMemoryKeyValueStore()),
    openDatabase: async () => {
      throw new Error('Database is not used by search');
    },
  });
  const queryClient = createQueryClient({ retry: false, gcTime: Infinity });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <DataServicesProvider services={services}>{children}</DataServicesProvider>
    </QueryClientProvider>
  );
  return { searchSongs, services, queryClient, wrapper };
}

describe('useSearchTracks', () => {
  it('stays idle for blank queries', async () => {
    const { searchSongs, wrapper } = setup();
    const { result } = await renderHook(() => useSearchTracks('   '), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.data).toBeUndefined();
    expect(searchSongs).not.toHaveBeenCalled();
  });

  it('searches, reuses cache keys, and updates for new params', async () => {
    const { searchSongs, wrapper } = setup();
    searchSongs.mockResolvedValueOnce(TRACKS_A);
    const { result, rerender } = await renderHook(
      (props: { query: string; limit?: number; enabled?: boolean }) =>
        useSearchTracks(props.query, { limit: props.limit, enabled: props.enabled }),
      {
        initialProps: { query: '  Never   Gonna ' } as {
          query: string;
          limit?: number;
          enabled?: boolean;
        },
        wrapper,
      },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(SEARCH_TRACKS_STALE_TIME_MS).toBe(120000);
    expect(DEFAULT_SEARCH_TRACK_LIMIT).toBe(30);
    expect(result.current.data).toEqual(TRACKS_A);
    expect(searchSongs).toHaveBeenCalledWith('Never   Gonna', 30);

    await rerender({ query: '  Never   Gonna  ' });
    await waitFor(() => expect(searchSongs).toHaveBeenCalledTimes(1));

    searchSongs.mockResolvedValueOnce(TRACKS_B);
    await rerender({ query: 'daft punk' });
    await waitFor(() => expect(result.current.data).toEqual(TRACKS_B));
    expect(searchSongs).toHaveBeenLastCalledWith('daft punk', 30);
    expect(searchSongs).toHaveBeenCalledTimes(2);

    searchSongs.mockResolvedValueOnce(TRACKS_C);
    await rerender({ query: 'daft punk', limit: 5 });
    await waitFor(() => expect(result.current.data).toEqual(TRACKS_C));
    expect(searchSongs).toHaveBeenLastCalledWith('daft punk', 5);
    expect(searchSongs).toHaveBeenCalledTimes(3);

    await rerender({ query: 'daft punk', limit: 5, enabled: false });
    expect(searchSongs).toHaveBeenCalledTimes(3);
  });

  it('respects enabled false for non-empty queries', async () => {
    const { searchSongs, wrapper } = setup();
    const { result } = await renderHook(
      () => useSearchTracks('never gonna', { enabled: false }),
      { wrapper },
    );
    expect(result.current.fetchStatus).toBe('idle');
    expect(searchSongs).not.toHaveBeenCalled();
  });

  it('surfaces search errors without retrying', async () => {
    const { searchSongs, wrapper } = setup();
    searchSongs.mockRejectedValue(new Error('search failed'));
    const { result } = await renderHook(() => useSearchTracks('broken'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('search failed');
    expect(searchSongs).toHaveBeenCalledTimes(1);
  });
});
