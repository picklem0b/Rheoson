/**
 * Hooks behind Android's pinned Feed chips and continuation pages.
 * Chip pages load through the same InnerTube client as the main feed, while
 * continuation shelves append locally and reset when the source token changes.
 */
import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { queryKeys } from '@/api/query/query.keys';
import { useDataServices } from '@/data/provider/DataServicesProvider';
import type { HomeChip, HomePage, HomeShelf } from '@/types/music/music.types';

import { HOME_FEED_STALE_TIME_MS } from './useHomeFeed';

/** Loads the shelves for one selected mood or activity chip. */
export function useHomeChipFeed(chip: HomeChip | null) {
  const services = useDataServices();

  return useQuery<HomePage>({
    queryKey: queryKeys.feed.chip(
      chip?.title ?? '',
      chip?.browseId ?? null,
      chip?.params ?? null,
    ),
    queryFn: () => services.innerTube.fetchHomeChip(chip ?? {}),
    enabled: chip !== null,
    staleTime: HOME_FEED_STALE_TIME_MS,
  });
}

export interface HomeContinuationState {
  shelves: HomeShelf[];
  hasMore: boolean;
  loadingMore: boolean;
  loadMore: () => Promise<void>;
}

interface InternalState {
  sourceToken: string | null;
  token: string | null;
  shelves: HomeShelf[];
  loading: boolean;
}

/** Loads the next page of shelves and appends them below the current rows. */
export function useHomeContinuationFeed(
  initialToken: string | null | undefined,
): HomeContinuationState {
  const services = useDataServices();
  const normalizedInitial = initialToken ?? null;
  const [rawState, setRawState] = useState<InternalState>(() => ({
    sourceToken: normalizedInitial,
    token: normalizedInitial,
    shelves: [],
    loading: false,
  }));
  // Derive a clean state when the source token changes; no effect needed.
  const state: InternalState =
    rawState.sourceToken === normalizedInitial
      ? rawState
      : {
          sourceToken: normalizedInitial,
          token: normalizedInitial,
          shelves: [],
          loading: false,
        };

  const loadMore = useCallback(async () => {
    const token = state.token;
    if (!token || state.loading) {
      return;
    }
    const sourceToken = state.sourceToken;
    setRawState((previous) => {
      const base =
        previous.sourceToken === sourceToken
          ? previous
          : { sourceToken, token, shelves: [], loading: false };
      return { ...base, loading: true };
    });
    try {
      const page = await services.innerTube.fetchHomeContinuation(token);
      setRawState((previous) => {
        if (previous.sourceToken !== sourceToken || previous.token !== token) {
          return previous;
        }
        return {
          ...previous,
          token:
            page.continuationToken && page.continuationToken !== token
              ? page.continuationToken
              : null,
          shelves:
            page.shelves.length > 0
              ? [...previous.shelves, ...page.shelves]
              : previous.shelves,
          loading: false,
        };
      });
    } catch {
      setRawState((previous) =>
        previous.sourceToken === sourceToken && previous.token === token
          ? { ...previous, loading: false }
          : previous,
      );
    }
  }, [services, state.loading, state.sourceToken, state.token]);

  return {
    shelves: state.shelves,
    hasMore: Boolean(state.token),
    loadingMore: state.loading,
    loadMore,
  };
}
