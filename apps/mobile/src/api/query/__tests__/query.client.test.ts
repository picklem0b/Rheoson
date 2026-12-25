import {
  createQueryClient,
  DEFAULT_QUERY_GC_TIME_MS,
  DEFAULT_QUERY_STALE_TIME_MS,
  MAX_QUERY_RETRIES,
  shouldRetryQuery,
} from '@/api/query/query.client';
import { HttpNetworkError, RequestTimeoutError } from '@/api/http/http.transport';
import { InnerTubeHttpError } from '@/api/innertube/innertube.client';

describe('query client defaults', () => {
  it('retries only transient failures up to the retry limit', () => {
    expect(MAX_QUERY_RETRIES).toBe(2);
    expect(shouldRetryQuery(0, new HttpNetworkError('offline'))).toBe(true);
    expect(shouldRetryQuery(1, new RequestTimeoutError(1000))).toBe(true);
    expect(shouldRetryQuery(2, new HttpNetworkError('offline'))).toBe(false);
    expect(shouldRetryQuery(0, new InnerTubeHttpError(408))).toBe(true);
    expect(shouldRetryQuery(0, new InnerTubeHttpError(429))).toBe(true);
    expect(shouldRetryQuery(0, new InnerTubeHttpError(500))).toBe(true);
    expect(shouldRetryQuery(0, new InnerTubeHttpError(503))).toBe(true);
    expect(shouldRetryQuery(0, new InnerTubeHttpError(400))).toBe(false);
    expect(shouldRetryQuery(0, new InnerTubeHttpError(404))).toBe(false);
    expect(shouldRetryQuery(0, new Error('other'))).toBe(false);
  });

  it('builds a query client with mobile-friendly defaults', () => {
    const client = createQueryClient();
    const defaults = client.getDefaultOptions();
    expect(defaults.queries).toMatchObject({
      staleTime: DEFAULT_QUERY_STALE_TIME_MS,
      gcTime: DEFAULT_QUERY_GC_TIME_MS,
      retry: shouldRetryQuery,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    });
    expect(defaults.mutations).toMatchObject({ retry: false });
  });

  it('accepts explicit overrides', () => {
    const retry = jest.fn(() => false);
    const client = createQueryClient({ retry, staleTime: 1234, gcTime: 5678 });
    const defaults = client.getDefaultOptions();
    expect(defaults.queries).toMatchObject({
      retry,
      staleTime: 1234,
      gcTime: 5678,
    });
  });
});
