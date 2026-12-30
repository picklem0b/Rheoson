import {
  fireEvent,
  render,
  waitFor,
  within,
} from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SearchScreen } from '@/features/search/SearchScreen';
import { recentSearchesStore } from '@/features/search/search.history';
import {
  useSearchAlbums,
  useSearchArtists,
  useSearchPlaylists,
} from '@/hooks/search/useSearchEntities';
import { useSearchSuggestions } from '@/hooks/search/useSearchSuggestions';
import { useSearchTracks } from '@/hooks/search/useSearchTracks';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type {
  YouTubeMusicEntity,
  YouTubeMusicTrack,
  YouTubePlaylistSummary,
} from '@/types/music/music.types';

jest.mock('@/hooks/search/useSearchTracks', () => ({
  useSearchTracks: jest.fn(),
}));
jest.mock('@/hooks/search/useSearchSuggestions', () => ({
  useSearchSuggestions: jest.fn(),
}));
jest.mock('@/hooks/search/useSearchEntities', () => ({
  useSearchArtists: jest.fn(),
  useSearchAlbums: jest.fn(),
  useSearchPlaylists: jest.fn(),
}));
jest.mock('@/features/search/search.history', () => ({
  recentSearchesStore: {
    load: jest.fn(async () => []),
    add: jest.fn(async () => []),
    remove: jest.fn(async () => []),
    clear: jest.fn(async () => []),
  },
}));
jest.mock('@/hooks/library/useLikedSongs', () => ({
  useLikedSongs: () => ({
    data: [],
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/hooks/library/useSetTrackLiked', () => ({
  useSetTrackLiked: () => ({ mutate: jest.fn() }),
}));

const mockUseSearchTracks = jest.mocked(useSearchTracks);
const mockUseSearchSuggestions = jest.mocked(useSearchSuggestions);
const mockUseSearchArtists = jest.mocked(useSearchArtists);
const mockUseSearchAlbums = jest.mocked(useSearchAlbums);
const mockUseSearchPlaylists = jest.mocked(useSearchPlaylists);
const mockLoad = jest.mocked(recentSearchesStore.load);
const mockAdd = jest.mocked(recentSearchesStore.add);
const mockRemove = jest.mocked(recentSearchesStore.remove);
const mockClear = jest.mocked(recentSearchesStore.clear);

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const TRACKS: YouTubeMusicTrack[] = [
  {
    videoId: 'track000001',
    title: 'Harder, Better, Faster, Stronger',
    artist: 'Daft Punk',
    album: 'Discovery',
    artworkUrl: 'https://example.com/art.jpg',
    durationSeconds: 225,
  },
  {
    videoId: 'track000002',
    title: 'No Artwork Song',
    artist: 'Unknown Artist',
    durationSeconds: 300,
  },
];

const ARTISTS: YouTubeMusicEntity[] = [
  {
    kind: 'artist',
    name: 'Daft Punk',
    subtitle: '2M monthly listeners',
    browseId: 'UCartist001',
    artworkUrl: 'https://example.com/artist.jpg',
  },
  {
    kind: 'artist',
    name: 'Daft Punk Tribute',
    browseId: 'UCartist002',
  },
];

const ALBUMS: YouTubeMusicEntity[] = [
  {
    kind: 'album',
    name: 'Discovery',
    subtitle: 'Daft Punk • Album • 2001',
    artist: 'Daft Punk',
    browseId: 'MPREb_album001',
    artworkUrl: 'https://example.com/album.jpg',
  },
  {
    kind: 'album',
    name: 'Homework',
    artist: 'Daft Punk',
    browseId: 'MPREb_album002',
  },
];

const PLAYLISTS: YouTubePlaylistSummary[] = [
  {
    id: 'PLmix001',
    title: 'Chill Mix',
    author: 'Author A',
    trackCountText: '25 songs',
    artworkUrl: 'https://example.com/mix.jpg',
  },
  {
    id: 'PLmix002',
    title: 'Radio Mix',
    author: 'YouTube Music',
  },
];

function queryResult(overrides: Record<string, unknown> = {}): never {
  return {
    data: undefined,
    isPending: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
    ...overrides,
  } as never;
}

function renderScreen(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="light">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

type ScreenQueries = Awaited<ReturnType<typeof renderScreen>>;

async function submitSearch(
  getByLabelText: ScreenQueries['getByLabelText'],
  getByTestId: ScreenQueries['getByTestId'],
  query: string,
) {
  await fireEvent.changeText(getByLabelText('Search music'), query);
  await fireEvent.press(getByTestId('search.direct'));
}

describe('SearchScreen', () => {
  beforeEach(() => {
    resetPlayerStoreForTests();
    mockUseSearchTracks.mockReset().mockReturnValue(queryResult());
    mockUseSearchSuggestions.mockReset().mockReturnValue(queryResult());
    mockUseSearchArtists.mockReset().mockReturnValue(queryResult());
    mockUseSearchAlbums.mockReset().mockReturnValue(queryResult());
    mockUseSearchPlaylists.mockReset().mockReturnValue(queryResult());
    mockLoad.mockReset().mockResolvedValue([]);
    mockAdd.mockReset().mockImplementation(async (query: string) => [query]);
    mockRemove.mockReset().mockResolvedValue([]);
    mockClear.mockReset().mockResolvedValue([]);
  });

  it('shows the prompt, recent searches, explore chips, and opens a recent search', async () => {
    mockLoad.mockResolvedValue(['jazz', 'daft punk']);
    mockUseSearchTracks.mockReturnValue(queryResult({ data: [] }));
    const { getByTestId, getByText, getByLabelText } = await renderScreen(
      <SearchScreen />,
    );

    expect(getByTestId('search.prompt')).toBeTruthy();
    await waitFor(() => expect(getByTestId('search.recent')).toBeTruthy());
    expect(getByText('jazz')).toBeTruthy();

    await fireEvent.press(getByTestId('search.recent.0'));

    expect(mockAdd).toHaveBeenCalledWith('jazz');
    expect(getByLabelText('Search music').props.value).toBe('jazz');
    expect(getByTestId('search.empty')).toBeTruthy();
  });

  it('removes one recent search and clears the rest', async () => {
    mockLoad.mockResolvedValue(['jazz', 'rock']);
    mockRemove.mockResolvedValue(['rock']);
    mockClear.mockResolvedValue([]);
    const { getByTestId, queryByTestId, queryByText } = await renderScreen(
      <SearchScreen />,
    );
    await waitFor(() => expect(getByTestId('search.recent')).toBeTruthy());

    await fireEvent.press(getByTestId('search.recent.remove.0'));
    expect(mockRemove).toHaveBeenCalledWith('jazz');
    await waitFor(() => expect(queryByText('jazz')).toBeNull());

    await fireEvent.press(getByTestId('search.recent.clear'));
    expect(mockClear).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(queryByTestId('search.recent')).toBeNull());
  });

  it('runs an explore genre search and records it', async () => {
    mockUseSearchTracks.mockReturnValue(queryResult({ data: [] }));
    const { getByTestId, getByLabelText } = await renderScreen(<SearchScreen />);

    await fireEvent.press(getByTestId('search.explore.Jazz'));

    expect(mockAdd).toHaveBeenCalledWith('Jazz');
    expect(getByLabelText('Search music').props.value).toBe('Jazz');
    expect(getByTestId('search.empty')).toBeTruthy();
  });

  it('shows suggestions while typing and searches the chosen suggestion', async () => {
    mockUseSearchSuggestions.mockReturnValue(
      queryResult({ data: ['daft punk', 'daft punk live', 'Discovery album'] }),
    );
    mockUseSearchTracks.mockReturnValue(queryResult({ data: TRACKS }));
    const { getByLabelText, getByTestId, getByText, queryByTestId } =
      await renderScreen(<SearchScreen />);

    await fireEvent.changeText(getByLabelText('Search music'), 'daft');

    expect(getByTestId('search.suggestions')).toBeTruthy();
    expect(getByText('Search for "daft"')).toBeTruthy();
    expect(mockUseSearchSuggestions).toHaveBeenLastCalledWith('daft', {
      enabled: true,
    });

    await fireEvent.press(getByTestId('search.suggestion.0'));

    expect(mockAdd).toHaveBeenCalledWith('daft punk');
    expect(getByLabelText('Search music').props.value).toBe('daft punk');
    expect(queryByTestId('search.suggestions')).toBeNull();
    expect(getByTestId('search.results')).toBeTruthy();
    expect(
      within(getByTestId('search.topResult')).getByText(
        'Harder, Better, Faster, Stronger',
      ),
    ).toBeTruthy();
  });

  it('puts matching recent searches above API suggestions', async () => {
    mockLoad.mockResolvedValue(['jazz piano', 'rock']);
    mockUseSearchSuggestions.mockReturnValue(
      queryResult({ data: ['jazz guitar', 'jazz piano'] }),
    );
    const { getByLabelText, getByTestId, getByText } = await renderScreen(
      <SearchScreen />,
    );
    await waitFor(() => expect(getByTestId('search.recent')).toBeTruthy());

    await fireEvent.changeText(getByLabelText('Search music'), 'jazz');

    expect(getByTestId('search.suggestion.recent.0')).toBeTruthy();
    expect(getByText('jazz piano')).toBeTruthy();
    expect(getByText('jazz guitar')).toBeTruthy();
    await fireEvent.press(getByTestId('search.suggestion.recent.0'));
    expect(mockAdd).toHaveBeenCalledWith('jazz piano');
  });

  it('supports a direct search without choosing a suggestion', async () => {
    mockUseSearchTracks.mockReturnValue(queryResult({ data: [] }));
    const { getByLabelText, getByTestId, getByText, queryByTestId } =
      await renderScreen(<SearchScreen />);

    await fireEvent.changeText(getByLabelText('Search music'), '  zzz  ');
    await fireEvent.press(getByTestId('search.direct'));

    expect(mockAdd).toHaveBeenCalledWith('zzz');
    expect(queryByTestId('search.suggestions')).toBeNull();
    expect(getByText('No songs found for "zzz"')).toBeTruthy();
  });

  it('renders the top song and the remaining track rows', async () => {
    mockUseSearchTracks.mockReturnValue(queryResult({ data: TRACKS }));
    const { getByLabelText, getByTestId, getByText } = await renderScreen(
      <SearchScreen />,
    );

    await submitSearch(getByLabelText, getByTestId, 'daft');

    const top = getByTestId('search.topResult');
    expect(within(top).getByText('Top song')).toBeTruthy();
    expect(
      within(top).getByText('Harder, Better, Faster, Stronger'),
    ).toBeTruthy();
    expect(getByTestId('search.track.track000002')).toBeTruthy();
    expect(getByText('Unknown Artist')).toBeTruthy();
    expect(getByText('5:00')).toBeTruthy();
    expect(mockUseSearchTracks).toHaveBeenLastCalledWith(
      'daft',
      expect.objectContaining({ enabled: true }),
    );
  });

  it('switches between artists, albums, and playlists tabs', async () => {
    mockUseSearchTracks.mockReturnValue(queryResult({ data: TRACKS }));
    mockUseSearchArtists.mockReturnValue(queryResult({ data: ARTISTS }));
    mockUseSearchAlbums.mockReturnValue(queryResult({ data: ALBUMS }));
    mockUseSearchPlaylists.mockReturnValue(queryResult({ data: PLAYLISTS }));
    const { getByLabelText, getByTestId, getByText } = await renderScreen(
      <SearchScreen />,
    );
    await submitSearch(getByLabelText, getByTestId, 'daft');
    expect(getByTestId('search.tab.tracks').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });

    await fireEvent.press(getByTestId('search.tab.artists'));
    expect(
      within(getByTestId('search.topResult')).getByText('Top artist'),
    ).toBeTruthy();
    expect(getByTestId('search.artist.UCartist002')).toBeTruthy();
    expect(getByText('Artist')).toBeTruthy();
    expect(mockUseSearchArtists).toHaveBeenLastCalledWith(
      'daft',
      expect.objectContaining({ enabled: true }),
    );

    await fireEvent.press(getByTestId('search.tab.albums'));
    expect(
      within(getByTestId('search.topResult')).getByText('Top album'),
    ).toBeTruthy();
    expect(getByTestId('search.album.MPREb_album002')).toBeTruthy();
    expect(getByText('Daft Punk')).toBeTruthy();

    await fireEvent.press(getByTestId('search.tab.playlists'));
    expect(
      within(getByTestId('search.topResult')).getByText('Top playlist'),
    ).toBeTruthy();
    expect(getByTestId('search.playlist.PLmix002')).toBeTruthy();
    expect(getByText('YouTube Music')).toBeTruthy();
  });

  it('shows a loading skeleton while results load', async () => {
    mockUseSearchTracks.mockReturnValue(
      queryResult({ isPending: true }),
    );
    const { getByLabelText, getByTestId, queryByTestId } =
      await renderScreen(<SearchScreen />);

    await submitSearch(getByLabelText, getByTestId, 'slow');

    expect(getByTestId('search.loading')).toBeTruthy();
    expect(queryByTestId('search.prompt')).toBeNull();
  });

  it('shows an error state and retries the active tab', async () => {
    const refetch = jest.fn(async () => undefined);
    mockUseSearchTracks.mockReturnValue(
      queryResult({ isError: true, refetch }),
    );
    const { getByLabelText, getByTestId, getByText } = await renderScreen(
      <SearchScreen />,
    );

    await submitSearch(getByLabelText, getByTestId, 'broken');

    expect(getByTestId('search.error')).toBeTruthy();
    expect(getByText('Search failed')).toBeTruthy();
    await fireEvent.press(getByText('Try again'));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state for an artist tab with no matches', async () => {
    mockUseSearchArtists.mockReturnValue(queryResult({ data: [] }));
    const { getByLabelText, getByTestId, getByText } = await renderScreen(
      <SearchScreen />,
    );
    await submitSearch(getByLabelText, getByTestId, 'nobody');
    await fireEvent.press(getByTestId('search.tab.artists'));

    expect(getByTestId('search.empty')).toBeTruthy();
    expect(getByText('No artists found for "nobody"')).toBeTruthy();
  });

  it('returns to the prompt when the query is cleared', async () => {
    mockUseSearchTracks.mockReturnValue(queryResult({ data: TRACKS }));
    const { getByLabelText, getByTestId, queryByTestId } =
      await renderScreen(<SearchScreen />);
    await submitSearch(getByLabelText, getByTestId, 'daft');
    expect(getByTestId('search.results')).toBeTruthy();

    await fireEvent.press(getByLabelText('Clear search'));

    expect(getByTestId('search.prompt')).toBeTruthy();
    expect(queryByTestId('search.results')).toBeNull();
    expect(getByLabelText('Search music').props.value).toBe('');
  });

  it('submits the field value from the keyboard action', async () => {
    mockUseSearchTracks.mockReturnValue(queryResult({ data: [] }));
    const { getByLabelText } = await renderScreen(<SearchScreen />);
    const input = getByLabelText('Search music');

    await fireEvent.changeText(input, 'keyboard query');
    await fireEvent(input, 'submitEditing');

    expect(mockAdd).toHaveBeenCalledWith('keyboard query');
  });

  it('plays the top result and a track row into the shared player queue', async () => {
    mockUseSearchTracks.mockReturnValue(queryResult({ data: TRACKS }));
    const { getByLabelText, getByTestId } = await renderScreen(<SearchScreen />);
    await submitSearch(getByLabelText, getByTestId, 'daft');

    await fireEvent.press(getByTestId('search.topResult'));
    expect(usePlayerStore.getState()).toMatchObject({
      isPlaying: true,
      currentIndex: 0,
    });
    expect(usePlayerStore.getState().queue.map((track) => track.name)).toEqual([
      'Harder, Better, Faster, Stronger',
      'No Artwork Song',
    ]);

    await fireEvent.press(getByTestId('search.track.track000002.main'));
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(usePlayerStore.getState().queue[1]?.name).toBe('No Artwork Song');
  });

  it('opens the track menu from a search row and plays from it', async () => {
    mockUseSearchTracks.mockReturnValue(queryResult({ data: TRACKS }));
    const { getByLabelText, getByTestId, getByText, queryByTestId } =
      await renderScreen(<SearchScreen />);
    await submitSearch(getByLabelText, getByTestId, 'daft');

    await fireEvent.press(getByTestId('search.track.track000002.menu'));
    expect(getByTestId('trackMenu.sheet')).toBeTruthy();
    expect(getByText('Track options')).toBeTruthy();

    await fireEvent.press(getByTestId('trackMenu.playNow'));
    expect(usePlayerStore.getState().queue.map((track) => track.name)).toEqual([
      'No Artwork Song',
    ]);
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(queryByTestId('trackMenu.sheet')).toBeNull();
  });
});
