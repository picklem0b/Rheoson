import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FeedScreen } from '@/features/feed/FeedScreen';
import { useHomeFeed } from '@/hooks/feed/useHomeFeed';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { HomePage } from '@/types/music/music.types';

jest.mock('@/stores/settings/settings.storage', () => ({
  settingsStorage: {
    load: jest.fn(async () => null),
    save: jest.fn(async () => undefined),
  },
}));
jest.mock('@/hooks/feed/useHomeFeed', () => ({
  useHomeFeed: jest.fn(),
}));

const mockUseHomeFeed = jest.mocked(useHomeFeed);
type HomeFeedQuery = ReturnType<typeof useHomeFeed>;

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const HOME_PAGE: HomePage = {
  shelves: [
    {
      title: 'Quick picks',
      subtitle: 'Songs chosen for you',
      items: [
        {
          kind: 'track',
          track: {
            videoId: 'track000001',
            title: 'One More Time',
            artist: 'Daft Punk feat. Romanthony',
            artworkUrl: 'https://example.com/one-more-time.jpg',
          },
        },
        {
          kind: 'track',
          aspectRatio: 'MUSIC_TWO_ROW_ITEM_THUMBNAIL_ASPECT_RATIO_RECTANGLE_16_9',
          track: {
            videoId: 'track000002',
            title: 'Wide Track',
            artist: 'Artist',
          },
          cardData: {
            isTwoRow: true,
            largeArtworkUrl: 'https://example.com/wide.jpg',
          },
        },
        {
          kind: 'playlist',
          playlist: {
            id: 'PL123',
            title: 'Late night',
            author: 'YouTube Music',
            trackCountText: '25 tracks',
          },
          collageArtworkUrls: ['https://example.com/collage.jpg'],
          previewSongs: [],
        },
        {
          kind: 'playlist',
          playlist: {
            id: 'PL456',
            title: 'Empty playlist',
          },
          collageArtworkUrls: [],
          previewSongs: [],
        },
        {
          kind: 'podcastEpisode',
          videoId: 'episode0001',
          title: 'Episode one',
          showName: 'Music Show',
          subtitle: 'Today',
          artworkUrl: null,
          thumbnailUrls: ['https://example.com/episode.jpg'],
        },
        {
          kind: 'podcastShow',
          browseId: 'show0000001',
          title: 'Podcast Show',
          author: 'Host',
          artworkUrl: 'https://example.com/show.jpg',
        },
      ],
    },
    {
      title: 'Keep listening',
      items: [
        {
          kind: 'track',
          track: {
            videoId: 'track000003',
            title: 'Aerodynamic',
            artist: 'Daft Punk',
            artworkUrl: 'https://example.com/aerodynamic.jpg',
          },
        },
      ],
    },
    {
      title: 'Hidden empty shelf',
      items: [],
    },
  ],
  chips: [],
  continuationToken: null,
  backgroundUrl: null,
};

const EMPTY_PAGE: HomePage = {
  shelves: [],
  chips: [],
  continuationToken: null,
  backgroundUrl: null,
};

function feedResult(overrides: Partial<HomeFeedQuery>): HomeFeedQuery {
  return {
    data: undefined,
    isPending: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
    ...overrides,
  } as unknown as HomeFeedQuery;
}

function renderScreen(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('FeedScreen', () => {
  beforeEach(() => {
    mockUseHomeFeed.mockReset();
  });

  it('shows a loading skeleton while the first feed request runs', async () => {
    mockUseHomeFeed.mockReturnValue(feedResult({ isPending: true }));
    const { getByTestId, queryByTestId, getByText } = await renderScreen(
      <FeedScreen />,
    );

    expect(getByTestId('feed.loading')).toBeTruthy();
    expect(queryByTestId('feed.empty')).toBeNull();
    expect(getByText('Feed')).toBeTruthy();
    expect(getByTestId('feed.appearanceButton')).toBeTruthy();
  });

  it('renders home shelves and cards for every shelf item kind', async () => {
    mockUseHomeFeed.mockReturnValue(
      feedResult({
        data: { page: HOME_PAGE, savedAtMillis: 123, fromCache: false },
      }),
    );
    const { getByText, getAllByText, getByTestId, queryByText } =
      await renderScreen(<FeedScreen />);

    expect(getByText('Quick picks')).toBeTruthy();
    expect(getByText('Songs chosen for you')).toBeTruthy();
    expect(getByText('One More Time')).toBeTruthy();
    expect(getAllByText('Daft Punk').length).toBeGreaterThanOrEqual(1);
    expect(getByText('Wide Track')).toBeTruthy();
    expect(getByText('Late night')).toBeTruthy();
    expect(getByText('YouTube Music \u2022 25 tracks')).toBeTruthy();
    expect(getByText('Episode one')).toBeTruthy();
    expect(getByText('Today \u2022 Music Show')).toBeTruthy();
    expect(getByText('Podcast Show')).toBeTruthy();
    expect(getByText('Aerodynamic')).toBeTruthy();
    expect(getByTestId('feed.shelf.0.item.0')).toBeTruthy();
    expect(getByTestId('feed.shelf.0.item.1')).toBeTruthy();
    expect(queryByText('Hidden empty shelf')).toBeNull();
  });

  it('shows an error state and retries the feed request', async () => {
    const refetch = jest.fn(async () => undefined);
    mockUseHomeFeed.mockReturnValue(
      feedResult({ isError: true, refetch: refetch as never }),
    );
    const { getByTestId, getByText } = await renderScreen(<FeedScreen />);

    expect(getByTestId('feed.error')).toBeTruthy();
    expect(getByText("Couldn't load your feed")).toBeTruthy();
    await fireEvent.press(getByText('Try again'));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state when the home feed has no shelves', async () => {
    mockUseHomeFeed.mockReturnValue(
      feedResult({
        data: { page: EMPTY_PAGE, savedAtMillis: null, fromCache: false },
      }),
    );
    const { getByTestId, getByText } = await renderScreen(<FeedScreen />);

    expect(getByTestId('feed.empty')).toBeTruthy();
    expect(getByText('Your feed is empty')).toBeTruthy();
  });

  it('opens the appearance sheet from the feed header', async () => {
    mockUseHomeFeed.mockReturnValue(
      feedResult({
        data: { page: EMPTY_PAGE, savedAtMillis: null, fromCache: false },
      }),
    );
    const { getByTestId, getByText, queryByTestId } = await renderScreen(
      <FeedScreen />,
    );

    await fireEvent.press(getByTestId('feed.appearanceButton'));
    expect(getByText('Appearance')).toBeTruthy();
    expect(queryByTestId('appearance.galleryButton')).toBeNull();
  });
});
