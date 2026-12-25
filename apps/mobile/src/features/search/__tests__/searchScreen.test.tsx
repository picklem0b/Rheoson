import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SearchScreen } from '@/features/search/SearchScreen';
import { useSearchTracks } from '@/hooks/search/useSearchTracks';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { YouTubeMusicTrack } from '@/types/music/music.types';

jest.mock('@/hooks/search/useSearchTracks', () => ({
  useSearchTracks: jest.fn(),
}));

const mockUseSearchTracks = jest.mocked(useSearchTracks);
type SearchQuery = ReturnType<typeof useSearchTracks>;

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
    durationSeconds: null,
  },
];

function searchResult(overrides: Partial<SearchQuery>): SearchQuery {
  return {
    data: undefined,
    isPending: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
    ...overrides,
  } as unknown as SearchQuery;
}

function renderScreen(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="light">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('SearchScreen', () => {
  beforeEach(() => {
    mockUseSearchTracks.mockReset();
  });

  it('shows the search prompt for an empty query', async () => {
    mockUseSearchTracks.mockReturnValue(searchResult({ isPending: true }));
    const { getByText, getByTestId } = await renderScreen(<SearchScreen />);

    expect(getByTestId('search.prompt')).toBeTruthy();
    expect(getByText('Search Rheoson')).toBeTruthy();
    expect(mockUseSearchTracks).toHaveBeenCalledWith('');
  });

  it('renders song results with artist, album, and duration', async () => {
    mockUseSearchTracks.mockReturnValue(
      searchResult({ data: TRACKS }),
    );
    const { getByText, getByTestId, getByLabelText, queryByTestId } =
      await renderScreen(<SearchScreen />);

    await fireEvent.changeText(getByLabelText('Search music'), 'daft punk');

    expect(mockUseSearchTracks).toHaveBeenLastCalledWith('daft punk');
    expect(queryByTestId('search.prompt')).toBeNull();
    expect(getByTestId('search.results')).toBeTruthy();
    expect(getByText('Harder, Better, Faster, Stronger')).toBeTruthy();
    expect(getByText('Daft Punk \u2022 Discovery')).toBeTruthy();
    expect(getByText('3:45')).toBeTruthy();
    expect(getByText('No Artwork Song')).toBeTruthy();
    expect(getByTestId('search.track.track000001')).toBeTruthy();
  });

  it('shows a loading skeleton while results load', async () => {
    mockUseSearchTracks.mockReturnValue(searchResult({ isPending: true }));
    const { getByLabelText, getByTestId, queryByTestId } =
      await renderScreen(<SearchScreen />);

    await fireEvent.changeText(getByLabelText('Search music'), 'jazz');

    expect(getByTestId('search.loading')).toBeTruthy();
    expect(queryByTestId('search.prompt')).toBeNull();
  });

  it('shows an empty state when no songs match', async () => {
    mockUseSearchTracks.mockReturnValue(searchResult({ data: [] }));
    const { getByLabelText, getByTestId, getByText } =
      await renderScreen(<SearchScreen />);

    await fireEvent.changeText(getByLabelText('Search music'), 'zzzz');

    expect(getByTestId('search.empty')).toBeTruthy();
    expect(getByText('No songs found for "zzzz"')).toBeTruthy();
  });

  it('shows an error state and retries the search', async () => {
    const refetch = jest.fn(async () => undefined);
    mockUseSearchTracks.mockReturnValue(
      searchResult({ isError: true, refetch: refetch as never }),
    );
    const { getByLabelText, getByTestId, getByText } =
      await renderScreen(<SearchScreen />);

    await fireEvent.changeText(getByLabelText('Search music'), 'broken');

    expect(getByTestId('search.error')).toBeTruthy();
    expect(getByText('Search failed')).toBeTruthy();
    await fireEvent.press(getByText('Try again'));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('returns to the prompt when the query is cleared', async () => {
    mockUseSearchTracks.mockReturnValue(searchResult({ data: TRACKS }));
    const { getByLabelText, getByTestId } = await renderScreen(
      <SearchScreen />,
    );

    await fireEvent.changeText(getByLabelText('Search music'), 'daft');
    expect(getByTestId('search.results')).toBeTruthy();
    await fireEvent.press(getByLabelText('Clear search'));
    expect(getByTestId('search.prompt')).toBeTruthy();
  });
});
