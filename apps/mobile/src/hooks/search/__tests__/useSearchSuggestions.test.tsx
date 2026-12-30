import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { InnerTubeClient } from '@/api/innertube/innertube.client';
import { createQueryClient } from '@/api/query/query.client';
import { DataServicesProvider } from '@/data/provider/DataServicesProvider';
import { createDataServices, type DataServices } from '@/data/services/data.services';
import {
  SEARCH_SUGGESTIONS_STALE_TIME_MS,
  useSearchSuggestions,
} from '@/hooks/search/useSearchSuggestions';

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
  const fetchSearchSuggestions = jest.fn<Promise<string[]>, [string]>();
  const innerTube = { fetchSearchSuggestions } as unknown as InnerTubeClient;
  const services = createDataServices({
    innerTube,
    openDatabase: async () => {
      throw new Error('Database is not used by the search hooks');
    },
  });
  const queryClient = createQueryClient({ retry: false, gcTime: Infinity });
  return {
    fetchSearchSuggestions,
    wrapper: createWrapper(services, queryClient),
  };
}

describe('useSearchSuggestions', () => {
  it('stays disabled for a blank query', async () => {
    const { fetchSearchSuggestions, wrapper } = setup();
    const { result } = await renderHook(
      () => useSearchSuggestions('   '),
      { wrapper },
    );

    expect(result.current.fetchStatus).toBe('idle');
    expect(fetchSearchSuggestions).not.toHaveBeenCalled();
  });

  it('fetches trimmed query suggestions', async () => {
    const { fetchSearchSuggestions, wrapper } = setup();
    fetchSearchSuggestions.mockResolvedValue(['daft punk', 'daft punk live']);

    const { result } = await renderHook(
      () => useSearchSuggestions('  daft '),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(SEARCH_SUGGESTIONS_STALE_TIME_MS).toBe(300_000);
    expect(fetchSearchSuggestions).toHaveBeenCalledWith('daft');
    expect(result.current.data).toEqual(['daft punk', 'daft punk live']);
  });

  it('stays disabled when the caller disables it', async () => {
    const { fetchSearchSuggestions, wrapper } = setup();
    const { result } = await renderHook(
      () => useSearchSuggestions('daft', { enabled: false }),
      { wrapper },
    );

    expect(result.current.fetchStatus).toBe('idle');
    expect(fetchSearchSuggestions).not.toHaveBeenCalled();
  });
});
