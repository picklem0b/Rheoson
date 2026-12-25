import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { InnerTubeClient } from '@/api/innertube/innertube.client';
import { createQueryClient } from '@/api/query/query.client';
import { DataServicesProvider } from '@/data/provider/DataServicesProvider';
import { createDataServices, type DataServices } from '@/data/services/data.services';
import {
  useSearchAlbums,
  useSearchArtists,
  useSearchPlaylists,
} from '@/hooks/search/useSearchEntities';
import type {
  YouTubeMusicEntity,
  YouTubePlaylistSummary,
} from '@/types/music/music.types';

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
  const searchArtists = jest.fn<Promise<YouTubeMusicEntity[]>, [string, number]>();
  const searchAlbums = jest.fn<Promise<YouTubeMusicEntity[]>, [string, number]>();
  const searchPlaylists = jest.fn<
    Promise<YouTubePlaylistSummary[]>,
    [string, number]
  >();
  const innerTube = {
    searchArtists,
    searchAlbums,
    searchPlaylists,
  } as unknown as InnerTubeClient;
  const services = createDataServices({
    innerTube,
    openDatabase: async () => {
      throw new Error('Database is not used by the search hooks');
    },
  });
  const queryClient = createQueryClient({ retry: false, gcTime: Infinity });
  return {
    searchArtists,
    searchAlbums,
    searchPlaylists,
    wrapper: createWrapper(services, queryClient),
  };
}

describe('search entity hooks', () => {
  it('loads artists, albums, and playlists with limits and enabled flags', async () => {
    const { searchArtists, searchAlbums, searchPlaylists, wrapper } = setup();
    const artist: YouTubeMusicEntity = {
      kind: 'artist',
      name: 'Daft Punk',
      browseId: 'UCartist001',
    };
    const album: YouTubeMusicEntity = {
      kind: 'album',
      name: 'Discovery',
      browseId: 'MPREb_album001',
    };
    const playlist: YouTubePlaylistSummary = {
      id: 'PLmix001',
      title: 'Chill Mix',
    };
    searchArtists.mockResolvedValue([artist]);
    searchAlbums.mockResolvedValue([album]);
    searchPlaylists.mockResolvedValue([playlist]);

    const { result } = await renderHook(
      () => ({
        artists: useSearchArtists('  daft ', { limit: 5 }),
        albums: useSearchAlbums('discovery', { enabled: false }),
        playlists: useSearchPlaylists('mix'),
      }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.artists.isSuccess).toBe(true));
    expect(searchArtists).toHaveBeenCalledWith('daft', 5);
    expect(result.current.artists.data).toEqual([artist]);
    expect(result.current.albums.fetchStatus).toBe('idle');
    expect(searchAlbums).not.toHaveBeenCalled();

    const albums = await renderHook(() => useSearchAlbums('discovery'), {
      wrapper,
    });
    await waitFor(() => expect(albums.result.current.isSuccess).toBe(true));
    expect(searchAlbums).toHaveBeenCalledWith('discovery', 30);
    expect(albums.result.current.data).toEqual([album]);

    const playlists = await renderHook(() => useSearchPlaylists('mix'), {
      wrapper,
    });
    await waitFor(() => expect(playlists.result.current.isSuccess).toBe(true));
    expect(searchPlaylists).toHaveBeenCalledWith('mix', 30);
    expect(playlists.result.current.data).toEqual([playlist]);
  });

  it('keeps every entity hook idle for a blank query', async () => {
    const { searchArtists, searchAlbums, searchPlaylists, wrapper } = setup();
    const { result } = await renderHook(
      () => ({
        artists: useSearchArtists('   '),
        albums: useSearchAlbums('   '),
        playlists: useSearchPlaylists('   '),
      }),
      { wrapper },
    );

    expect(result.current.artists.fetchStatus).toBe('idle');
    expect(result.current.albums.fetchStatus).toBe('idle');
    expect(result.current.playlists.fetchStatus).toBe('idle');
    expect(searchArtists).not.toHaveBeenCalled();
    expect(searchAlbums).not.toHaveBeenCalled();
    expect(searchPlaylists).not.toHaveBeenCalled();
  });
});
