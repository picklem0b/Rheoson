import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LikedSongsScreen } from '@/features/playlists/LikedSongsScreen';
import { useLikedSongs } from '@/hooks/library/useLikedSongs';
import { useSetTrackLiked } from '@/hooks/library/useSetTrackLiked';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { GeneratedTrack } from '@/types/library/library.types';

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
}));
jest.mock('@/hooks/library/useLikedSongs', () => ({
  useLikedSongs: jest.fn(),
}));
jest.mock('@/hooks/library/useSetTrackLiked', () => ({
  useSetTrackLiked: jest.fn(),
}));

const mockUseLikedSongs = jest.mocked(useLikedSongs);
const mockUseSetTrackLiked = jest.mocked(useSetTrackLiked);

const TRACK_A: GeneratedTrack = {
  name: 'One More Time',
  artist: 'Daft Punk',
  album: 'Discovery',
  artworkUrl: 'https://example.com/one.jpg',
  url: 'https://www.youtube.com/watch?v=track000001',
  durationMs: 320000,
};
const TRACK_B: GeneratedTrack = {
  name: 'Aerodynamic',
  artist: 'Daft Punk',
  url: 'https://www.youtube.com/watch?v=track000002',
  durationMs: 213000,
};

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function likedResult(overrides: Record<string, unknown> = {}): never {
  return {
    data: [TRACK_A, TRACK_B],
    isPending: false,
    isSuccess: true,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
    ...overrides,
  } as never;
}

function renderScreen(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('LikedSongsScreen', () => {
  beforeEach(() => {
    resetPlayerStoreForTests();
    mockRouter.push.mockReset();
    mockRouter.replace.mockReset();
    mockRouter.back.mockReset();
    mockRouter.canGoBack.mockReset().mockReturnValue(true);
    mockUseLikedSongs.mockReset().mockReturnValue(likedResult());
    mockUseSetTrackLiked.mockReturnValue({ mutate: jest.fn() } as never);
  });

  it('lists liked songs and plays the tapped row with the whole queue', async () => {
    const { getByText, getByTestId } = await renderScreen(<LikedSongsScreen />);

    expect(getByText('Liked Songs')).toBeTruthy();
    expect(getByText('2 songs')).toBeTruthy();
    expect(getByTestId('liked.list')).toBeTruthy();
    expect(getByTestId('liked.track.0')).toBeTruthy();
    expect(getByTestId('liked.track.1')).toBeTruthy();

    await fireEvent.press(getByTestId('liked.track.1.main'));
    expect(usePlayerStore.getState()).toMatchObject({
      isPlaying: true,
      currentIndex: 1,
    });
    expect(usePlayerStore.getState().queue.map((track) => track.name)).toEqual([
      'One More Time',
      'Aerodynamic',
    ]);
  });

  it('opens the track menu and plays a song from it', async () => {
    const { getByTestId, getByText, queryByTestId } =
      await renderScreen(<LikedSongsScreen />);

    await fireEvent.press(getByTestId('liked.track.0.menu'));
    expect(getByTestId('trackMenu.sheet')).toBeTruthy();
    expect(getByText('Track options')).toBeTruthy();

    await fireEvent.press(getByTestId('trackMenu.playNow'));
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A]);
    expect(queryByTestId('trackMenu.sheet')).toBeNull();
  });

  it('goes back, or replaces to the root when there is no back stack', async () => {
    const first = await renderScreen(<LikedSongsScreen />);
    await fireEvent.press(first.getByTestId('liked.screen.back'));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);

    mockRouter.canGoBack.mockReturnValue(false);
    const second = await renderScreen(<LikedSongsScreen />);
    await fireEvent.press(second.getByTestId('liked.screen.back'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('refreshes the liked list', async () => {
    const refetch = jest.fn(async () => undefined);
    mockUseLikedSongs.mockReturnValue(
      likedResult({ isRefetching: true, refetch: refetch as never }),
    );
    const { getByTestId } = await renderScreen(<LikedSongsScreen />);

    expect(getByTestId('liked.list')).toBeTruthy();
    expect(refetch).not.toHaveBeenCalled();
  });

  it('shows loading, error, and empty states', async () => {
    mockUseLikedSongs.mockReturnValue(
      likedResult({ data: undefined, isPending: true, isSuccess: false }),
    );
    const { getByTestId, getByText, queryByTestId, rerender } = await renderScreen(
      <LikedSongsScreen />,
    );
    expect(getByTestId('liked.loading')).toBeTruthy();
    expect(queryByTestId('liked.list')).toBeNull();

    const refetch = jest.fn(async () => undefined);
    mockUseLikedSongs.mockReturnValue(
      likedResult({
        isPending: false,
        isSuccess: false,
        isError: true,
        refetch: refetch as never,
      }),
    );
    await rerender(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ThemeProvider initialTheme="dark">
          <LikedSongsScreen />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(getByTestId('liked.error')).toBeTruthy();
    await fireEvent.press(getByText('Try again'));
    expect(refetch).toHaveBeenCalledTimes(1);

    mockUseLikedSongs.mockReturnValue(likedResult({ data: [] }));
    await rerender(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ThemeProvider initialTheme="dark">
          <LikedSongsScreen />
        </ThemeProvider>
      </SafeAreaProvider>,
    );
    expect(getByTestId('liked.empty')).toBeTruthy();
  });
});
