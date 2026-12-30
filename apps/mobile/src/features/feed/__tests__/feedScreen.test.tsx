import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FeedScreen } from '@/features/feed/FeedScreen';
import {
  useHomeChipFeed,
  useHomeContinuationFeed,
} from '@/hooks/feed/useHomeChips';
import { useHomeFeed } from '@/hooks/feed/useHomeFeed';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { HomeChip, HomePage } from '@/types/music/music.types';

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
}));
jest.mock('@/stores/settings/settings.storage', () => ({
  settingsStorage: {
    load: jest.fn(async () => null),
    save: jest.fn(async () => undefined),
  },
}));
jest.mock('@/hooks/feed/useHomeFeed', () => ({
  useHomeFeed: jest.fn(),
}));
jest.mock('@/hooks/feed/useHomeChips', () => ({
  useHomeChipFeed: jest.fn(),
  useHomeContinuationFeed: jest.fn(),
}));

const mockUseHomeFeed = jest.mocked(useHomeFeed);
const mockUseHomeChipFeed = jest.mocked(useHomeChipFeed);
const mockUseHomeContinuationFeed = jest.mocked(useHomeContinuationFeed);
type HomeFeedQuery = ReturnType<typeof useHomeFeed>;
type HomeChipQuery = ReturnType<typeof useHomeChipFeed>;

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

function chipResult(overrides: Partial<HomeChipQuery>): HomeChipQuery {
  return {
    data: undefined,
    isPending: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
    ...overrides,
  } as unknown as HomeChipQuery;
}

function continuationResult(
  overrides: Partial<ReturnType<typeof useHomeContinuationFeed>> = {},
) {
  return {
    shelves: [],
    hasMore: false,
    loadingMore: false,
    loadMore: jest.fn(async () => undefined),
    ...overrides,
  };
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
    resetPlayerStoreForTests();
    mockRouter.push.mockReset();
    mockUseHomeFeed.mockReset();
    mockUseHomeChipFeed.mockReset();
    mockUseHomeChipFeed.mockReturnValue(chipResult({}));
    mockUseHomeContinuationFeed.mockReset();
    mockUseHomeContinuationFeed.mockReturnValue(continuationResult());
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

  it('shows chips, loads a chip feed, and returns to All', async () => {
    const chip: HomeChip = { title: 'Chill', params: 'chill-params' };
    const basePage: HomePage = { ...HOME_PAGE, chips: [chip] };
    const chipPage: HomePage = {
      shelves: [
        {
          title: 'Chill shelf',
          items: [
            {
              kind: 'track',
              track: {
                videoId: 'chill000001',
                title: 'Chill Track',
                artist: 'Calm Artist',
              },
            },
          ],
        },
      ],
      chips: [],
      continuationToken: null,
      backgroundUrl: null,
    };
    mockUseHomeFeed.mockReturnValue(
      feedResult({
        data: { page: basePage, savedAtMillis: null, fromCache: false },
      }),
    );
    mockUseHomeChipFeed.mockImplementation((selected) =>
      selected ? chipResult({ data: chipPage }) : chipResult({}),
    );
    const { getByTestId, getByText, queryByText } = await renderScreen(
      <FeedScreen />,
    );

    expect(getByTestId('feed.chips')).toBeTruthy();
    expect(queryByText('Chill Track')).toBeNull();
    await fireEvent.press(getByTestId('feed.chip.0'));

    expect(mockUseHomeChipFeed).toHaveBeenLastCalledWith(chip);
    expect(getByText('Chill shelf')).toBeTruthy();
    expect(getByText('Chill Track')).toBeTruthy();
    expect(queryByText('Quick picks')).toBeNull();

    await fireEvent.press(getByTestId('feed.chip.0'));
    expect(mockUseHomeChipFeed).toHaveBeenLastCalledWith(null);
    expect(getByText('Quick picks')).toBeTruthy();
  });

  it('loads more shelves and shows a spinner while the next page loads', async () => {
    const loadMore = jest.fn(async () => undefined);
    mockUseHomeFeed.mockReturnValue(
      feedResult({
        data: { page: HOME_PAGE, savedAtMillis: null, fromCache: false },
      }),
    );
    mockUseHomeContinuationFeed.mockReturnValue(
      continuationResult({ hasMore: true, loadMore }),
    );
    const { getByTestId, rerender } = await renderScreen(<FeedScreen />);

    expect(mockUseHomeContinuationFeed).toHaveBeenCalledWith(null);
    await fireEvent.press(getByTestId('feed.loadMore'));
    expect(loadMore).toHaveBeenCalledTimes(1);

    mockUseHomeFeed.mockReturnValue(
      feedResult({
        data: { page: HOME_PAGE, savedAtMillis: null, fromCache: false },
      }),
    );
    mockUseHomeContinuationFeed.mockReturnValue(
      continuationResult({ hasMore: true, loadingMore: true, loadMore }),
    );
    await rerender(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ThemeProvider initialTheme="dark">
          <FeedScreen />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(getByTestId('feed.loadingMore')).toBeTruthy();
  });

  it('shows a chip empty state when the selected chip has no shelves', async () => {
    const chip: HomeChip = { title: 'Focus', browseId: 'FEfocus' };
    const basePage: HomePage = { ...HOME_PAGE, chips: [chip] };
    mockUseHomeFeed.mockReturnValue(
      feedResult({
        data: { page: basePage, savedAtMillis: null, fromCache: false },
      }),
    );
    mockUseHomeChipFeed.mockImplementation((selected) =>
      selected
        ? chipResult({
            data: {
              shelves: [],
              chips: [],
              continuationToken: null,
              backgroundUrl: null,
            },
          })
        : chipResult({}),
    );
    const { getByTestId, getByText } = await renderScreen(<FeedScreen />);

    await fireEvent.press(getByTestId('feed.chip.0'));
    expect(getByTestId('feed.empty')).toBeTruthy();
    expect(getByText('Nothing in this chip yet')).toBeTruthy();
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

  it('opens Liked Songs from the header and plays track shelf cards', async () => {
    mockUseHomeFeed.mockReturnValue(
      feedResult({
        data: { page: HOME_PAGE, savedAtMillis: null, fromCache: false },
      }),
    );
    const { getByTestId } = await renderScreen(<FeedScreen />);

    await fireEvent.press(getByTestId('feed.likedButton'));
    expect(mockRouter.push).toHaveBeenCalledWith('/liked');

    await fireEvent.press(getByTestId('feed.shelf.0.item.0'));
    expect(usePlayerStore.getState()).toMatchObject({
      isPlaying: true,
      currentIndex: 0,
    });
    expect(usePlayerStore.getState().queue.map((track) => track.name)).toEqual([
      'One More Time',
      'Wide Track',
    ]);

    await fireEvent.press(getByTestId('feed.shelf.0.item.1'));
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(usePlayerStore.getState().queue[1]?.name).toBe('Wide Track');
  });
});
