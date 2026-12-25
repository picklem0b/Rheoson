import { QueryClient } from '@tanstack/react-query';

import { HttpNetworkError, RequestTimeoutError } from '../http/http.transport';
import { InnerTubeHttpError } from '../innertube/innertube.client';

export const MAX_QUERY_RETRIES = 2;
export const DEFAULT_QUERY_STALE_TIME_MS = 60_000;
export const DEFAULT_QUERY_GC_TIME_MS = 24 * 60 * 60 * 1000;

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) {
    return false;
  }
  if (error instanceof InnerTubeHttpError) {
    return (
      error.responseCode === 408 ||
      error.responseCode === 429 ||
      (error.responseCode >= 500 && error.responseCode <= 599)
    );
  }
  return error instanceof HttpNetworkError || error instanceof RequestTimeoutError;
}

export interface CreateQueryClientOptions {
  retry?: boolean | number | ((failureCount: number, error: unknown) => boolean);
  staleTime?: number;
  gcTime?: number;
}

export function createQueryClient(options: CreateQueryClientOptions = {}): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: options.staleTime ?? DEFAULT_QUERY_STALE_TIME_MS,
        gcTime: options.gcTime ?? DEFAULT_QUERY_GC_TIME_MS,
        retry: options.retry ?? shouldRetryQuery,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
