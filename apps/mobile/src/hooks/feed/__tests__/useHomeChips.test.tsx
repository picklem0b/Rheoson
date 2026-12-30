import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { InnerTubeClient } from '@/api/innertube/innertube.client';
import { createQueryClient } from '@/api/query/query.client';
import { DataServicesProvider } from '@/data/provider/DataServicesProvider';
import { createDataServices, type DataServices } from '@/data/services/data.services';
import {
  useHomeChipFeed,
  useHomeContinuationFeed,
} from '@/hooks/feed/useHomeChips';
import type { HomeChip, HomePage, HomeShelf } from '@/types/music/music.types';

function createWrapper(services: DataServices, queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <DataServicesProvider services={services}>{children}</DataServicesProvider>
      </QueryClientProvider>
    );
  };
}

function setup() {
  const fetchHomeChip = jest.fn<Promise<HomePage>, [HomeChip]>();
  const fetchHomeContinuation = jest.fn<Promise<HomePage>, [string]>();
  const innerTube = {
    fetchHomeChip,
    fetchHomeContinuation,
  } as unknown as InnerTubeClient;
  const services = createDataServices({
    innerTube,
    openDatabase: async () => {
      throw new Error('Database is not used by the feed hooks');
    },
  });
  const queryClient = createQueryClient({ retry: false, gcTime: Infinity });
  return {
    fetchHomeChip,
    fetchHomeContinuation,
    services,
    queryClient,
    wrapper: createWrapper(services, queryClient),
  };
}

const CHIP: HomeChip = { title: 'Chill', params: 'chip-params' };
const SHELF_A: HomeShelf = { title: 'First page', items: [] };
const SHELF_B: HomeShelf = { title: 'Second page', items: [] };

function page(shelves: HomeShelf[], continuationToken: string | null): HomePage {
  return { shelves, chips: [], continuationToken, backgroundUrl: null };
}

describe('useHomeChipFeed', () => {
  it('stays idle when no chip is selected', async () => {
    const { fetchHomeChip, wrapper } = setup();
    const { result } = await renderHook(() => useHomeChipFeed(null), { wrapper });

    expect(result.current.isPending).toBe(true);
    expect(result.current.fetchStatus).toBe('idle');
    expect(fetchHomeChip).not.toHaveBeenCalled();
  });

  it('loads and caches the selected chip page', async () => {
    const { fetchHomeChip, wrapper } = setup();
    fetchHomeChip.mockResolvedValue(page([SHELF_A], 'NEXT'));

    const { result } = await renderHook(() => useHomeChipFeed(CHIP), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchHomeChip).toHaveBeenCalledWith(CHIP);
    expect(result.current.data?.shelves).toEqual([SHELF_A]);
    expect(result.current.data?.continuationToken).toBe('NEXT');
  });
});

describe('useHomeContinuationFeed', () => {
  it('appends continuation shelves until the token is exhausted', async () => {
    const { fetchHomeContinuation, wrapper } = setup();
    fetchHomeContinuation
      .mockResolvedValueOnce(page([SHELF_A], 'T2'))
      .mockResolvedValueOnce(page([SHELF_B], null));

    const { result } = await renderHook(() => useHomeContinuationFeed('T1'), {
      wrapper,
    });
    expect(result.current.hasMore).toBe(true);

    await act(async () => {
      await result.current.loadMore();
    });
    await waitFor(() => expect(result.current.shelves).toEqual([SHELF_A]));
    expect(result.current.hasMore).toBe(true);
    expect(fetchHomeContinuation).toHaveBeenCalledWith('T1');

    await act(async () => {
      await result.current.loadMore();
    });
    await waitFor(() =>
      expect(result.current.shelves).toEqual([SHELF_A, SHELF_B]),
    );
    expect(result.current.hasMore).toBe(false);
    expect(fetchHomeContinuation).toHaveBeenCalledWith('T2');
  });

  it('stops when the server repeats the same continuation token', async () => {
    const { fetchHomeContinuation, wrapper } = setup();
    fetchHomeContinuation.mockResolvedValue(page([SHELF_A], 'T1'));

    const { result } = await renderHook(() => useHomeContinuationFeed('T1'), {
      wrapper,
    });
    await act(async () => {
      await result.current.loadMore();
    });
    await waitFor(() => expect(result.current.shelves).toEqual([SHELF_A]));
    expect(result.current.hasMore).toBe(false);
  });

  it('keeps the current token when a continuation request fails', async () => {
    const { fetchHomeContinuation, wrapper } = setup();
    fetchHomeContinuation.mockRejectedValue(new Error('offline'));

    const { result } = await renderHook(() => useHomeContinuationFeed('T1'), {
      wrapper,
    });
    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.loadingMore).toBe(false);
    expect(result.current.hasMore).toBe(true);
    expect(result.current.shelves).toEqual([]);
  });

  it('clears loaded shelves when the source token changes', async () => {
    const { fetchHomeContinuation, wrapper } = setup();
    fetchHomeContinuation.mockResolvedValue(page([SHELF_A], 'T1'));

    const { result, rerender } = await renderHook(
      ({ token }: { token: string | null }) => useHomeContinuationFeed(token),
      { initialProps: { token: 'T1' }, wrapper },
    );
    await act(async () => {
      await result.current.loadMore();
    });
    await waitFor(() => expect(result.current.shelves).toEqual([SHELF_A]));

    await rerender({ token: 'NEW' });
    expect(result.current.shelves).toEqual([]);
    expect(result.current.hasMore).toBe(true);
  });

  it('does not load when there is no token', async () => {
    const { fetchHomeContinuation, wrapper } = setup();
    const { result } = await renderHook(() => useHomeContinuationFeed(null), {
      wrapper,
    });
    await act(async () => {
      await result.current.loadMore();
    });
    expect(result.current.hasMore).toBe(false);
    expect(fetchHomeContinuation).not.toHaveBeenCalled();
  });
});
