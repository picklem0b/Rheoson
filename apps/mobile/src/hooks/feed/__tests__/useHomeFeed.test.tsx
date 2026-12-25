import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createQueryClient } from '@/api/query/query.client';
import type { InnerTubeClient } from '@/api/innertube/innertube.client';
import {
  DataServicesProvider,
} from '@/data/provider/DataServicesProvider';
import { createDataServices, type DataServices } from '@/data/services/data.services';
import { FEED_CACHE_KEY, FeedCache } from '@/db/cache/feed.cache';
import { createMemoryKeyValueStore, type MemoryKeyValueStore } from '@/db/__tests__/memoryKvStore';
import { HOME_FEED_STALE_TIME_MS, useHomeFeed } from '@/hooks/feed/useHomeFeed';
import type { HomePage } from '@/types/music/music.types';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => true),
  },
}));

const REMOTE_PAGE: HomePage = {
  shelves: [{ title: 'Remote picks', items: [] }],
  chips: [],
  continuationToken: null,
  backgroundUrl: null,
};
const UPDATED_PAGE: HomePage = {
  shelves: [{ title: 'Fresh picks', items: [] }],
  chips: [{ title: 'Chill', params: 'chip-params' }],
  continuationToken: 'NEXT',
  backgroundUrl: 'https://example.com/bg.jpg',
};
const EMPTY_PAGE: HomePage = {
  shelves: [],
  chips: [],
  continuationToken: null,
  backgroundUrl: null,
};
const CACHED_PAGE: HomePage = {
  shelves: [{ title: 'Cached picks', items: [] }],
  chips: [],
  continuationToken: 'OLD_TOKEN',
  backgroundUrl: null,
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

function setup(options: { cached?: HomePage } = {}) {
  const storage: MemoryKeyValueStore = createMemoryKeyValueStore();
  const seedCache = new FeedCache(storage, () => 555);
  if (options.cached) {
    void seedCache.write(options.cached);
  }
  const feedCache = new FeedCache(storage, () => 777);
  const fetchHomePage = jest.fn<Promise<HomePage>, []>();
  const innerTube = { fetchHomePage } as unknown as InnerTubeClient;
  const services = createDataServices({
    innerTube,
    feedCache,
    openDatabase: async () => {
      throw new Error('Database is not used by the feed hook');
    },
  });
  const queryClient = createQueryClient({ retry: false, gcTime: Infinity });
  return {
    storage,
    seedCache,
    feedCache,
    fetchHomePage,
    services,
    queryClient,
    wrapper: createWrapper(services, queryClient),
  };
}

describe('useHomeFeed', () => {
  it('fetches remote shelves, caches them, and refreshes on refetch', async () => {
    const { storage, fetchHomePage, services, wrapper } = setup();
    fetchHomePage.mockResolvedValue(REMOTE_PAGE);
    const { result } = await renderHook(() => useHomeFeed(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(HOME_FEED_STALE_TIME_MS).toBe(300000);
    expect(result.current.data).toEqual({
      page: REMOTE_PAGE,
      savedAtMillis: 777,
      fromCache: false,
    });
    expect(fetchHomePage).toHaveBeenCalledTimes(1);
    const cached = await services.feedCache.read();
    expect(cached).toEqual({ version: 1, savedAtMillis: 777, page: REMOTE_PAGE });
    expect(storage.values.has(FEED_CACHE_KEY)).toBe(true);

    fetchHomePage.mockResolvedValue(UPDATED_PAGE);
    await act(async () => {
      await result.current.refetch();
    });
    await waitFor(() =>
      expect(result.current.data).toEqual({
        page: UPDATED_PAGE,
        savedAtMillis: 777,
        fromCache: false,
      }),
    );
    expect(fetchHomePage).toHaveBeenCalledTimes(2);
    expect((await services.feedCache.read())?.page).toEqual(UPDATED_PAGE);
  });

  it('keeps cached shelves when the remote feed is empty', async () => {
    const { storage, fetchHomePage, wrapper } = setup({ cached: CACHED_PAGE });
    await Promise.resolve();
    fetchHomePage.mockResolvedValue(EMPTY_PAGE);
    const { result } = await renderHook(() => useHomeFeed(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      page: CACHED_PAGE,
      savedAtMillis: 555,
      fromCache: true,
    });
    const stored = JSON.parse(storage.values.get(FEED_CACHE_KEY) ?? '{}') as {
      savedAtMillis: number;
      page: HomePage;
    };
    expect(stored.savedAtMillis).toBe(555);
    expect(stored.page).toEqual(CACHED_PAGE);
  });

  it('falls back to the cached feed when the network request fails', async () => {
    const { fetchHomePage, wrapper } = setup({ cached: CACHED_PAGE });
    await Promise.resolve();
    fetchHomePage.mockRejectedValue(new Error('offline'));
    const { result } = await renderHook(() => useHomeFeed(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      page: CACHED_PAGE,
      savedAtMillis: 555,
      fromCache: true,
    });
  });

  it('surfaces errors when the request fails and no cache exists', async () => {
    const { fetchHomePage, wrapper } = setup();
    fetchHomePage.mockRejectedValue(new Error('offline'));
    const { result } = await renderHook(() => useHomeFeed(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('offline');
    expect(fetchHomePage).toHaveBeenCalledTimes(1);
  });

  it('returns an empty remote feed without writing a cache entry', async () => {
    const { storage, fetchHomePage, wrapper } = setup();
    fetchHomePage.mockResolvedValue(EMPTY_PAGE);
    const { result } = await renderHook(() => useHomeFeed(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      page: EMPTY_PAGE,
      savedAtMillis: null,
      fromCache: false,
    });
    expect(storage.values.has(FEED_CACHE_KEY)).toBe(false);
  });
});
