import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FullPlayer } from '@/features/player/FullPlayer';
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
  durationMs: 200000,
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

function screenTree(screen: ReactElement = <FullPlayer />) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>
  );
}

describe('FullPlayer', () => {
  let mutate: jest.Mock;

  beforeEach(() => {
    resetPlayerStoreForTests();
    mutate = jest.fn();
    mockRouter.back.mockReset();
    mockRouter.replace.mockReset();
    mockRouter.canGoBack.mockReset().mockReturnValue(true);
    mockUseLikedSongs.mockReset().mockReturnValue({ data: [] } as never);
    mockUseSetTrackLiked.mockReturnValue({ mutate } as never);
  });

  it('shows an empty state and closes or replaces to the root', async () => {
    const { getByTestId, getByText, queryByTestId, rerender } =
      await render(screenTree());

    expect(getByTestId('player.screen')).toBeTruthy();
    expect(getByTestId('player.empty')).toBeTruthy();
    expect(getByText('Nothing playing')).toBeTruthy();
    expect(queryByTestId('player.queueButton')).toBeNull();

    await fireEvent.press(getByTestId('player.close'));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);

    mockRouter.canGoBack.mockReturnValue(false);
    await rerender(screenTree());
    await fireEvent.press(getByTestId('player.close'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('renders current track details and transport controls', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B], 0);
    const { getByTestId, getByText } = await render(screenTree());

    expect(getByTestId('player.artwork')).toBeTruthy();
    expect(getByTestId('player.title').props.children).toBe('One More Time');
    expect(getByTestId('player.artist').props.children).toBe('Daft Punk');
    expect(getByTestId('player.album').props.children).toBe('Discovery');
    expect(getByText('Now Playing')).toBeTruthy();
    expect(getByTestId('player.headerSubtitle').props.children).toBe('1 of 2');

    await fireEvent.press(getByTestId('player.playPause'));
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    await fireEvent.press(getByTestId('player.playPause'));
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    await fireEvent.press(getByTestId('player.next'));
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(getByTestId('player.title').props.children).toBe('Aerodynamic');

    await fireEvent.press(getByTestId('player.previous'));
    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it('toggles shuffle and cycles repeat modes', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B], 0);
    const { getByTestId, queryByTestId } = await render(screenTree());
    const shuffle = getByTestId('player.shuffle');
    const repeat = getByTestId('player.repeat');

    expect(shuffle.props.accessibilityLabel).toBe('Shuffle off');
    expect(shuffle.props.accessibilityState.selected).toBe(false);
    await fireEvent.press(shuffle);
    expect(usePlayerStore.getState().shuffleEnabled).toBe(true);
    expect(getByTestId('player.shuffle').props.accessibilityLabel).toBe(
      'Shuffle on',
    );

    expect(repeat.props.accessibilityLabel).toBe('Repeat off');
    expect(repeat.props.accessibilityState.selected).toBe(false);
    await fireEvent.press(repeat);
    expect(getByTestId('player.repeat').props.accessibilityLabel).toBe(
      'Repeat all',
    );
    expect(getByTestId('player.repeat').props.accessibilityState.selected).toBe(
      true,
    );
    await fireEvent.press(getByTestId('player.repeat'));
    expect(getByTestId('player.repeat').props.accessibilityLabel).toBe(
      'Repeat one',
    );
    expect(getByTestId('player.repeatOneBadge')).toBeTruthy();
    await fireEvent.press(getByTestId('player.repeat'));
    expect(getByTestId('player.repeat').props.accessibilityLabel).toBe(
      'Repeat off',
    );
    expect(queryByTestId('player.repeatOneBadge')).toBeNull();
  });

  it('seeks when the progress bar is tapped', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId } = await render(screenTree());
    const bar = getByTestId('player.seekBar');

    expect(getByTestId('player.seekBar.total').props.children).toBe('3:20');
    await fireEvent(bar, 'layout', {
      nativeEvent: { layout: { width: 200, height: 28 } },
    });
    await fireEvent.press(bar, { nativeEvent: { locationX: 100 } });
    expect(usePlayerStore.getState().positionMs).toBe(100000);
    expect(getByTestId('player.seekBar.current').props.children).toBe('1:40');
  });

  it('likes and unlikes the current track', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId, rerender } = await render(screenTree());

    expect(getByTestId('player.like').props.accessibilityLabel).toBe('Like');
    expect(getByTestId('player.like').props.accessibilityState).toMatchObject({
      selected: false,
    });
    await fireEvent.press(getByTestId('player.like'));
    expect(mutate).toHaveBeenCalledWith({ track: TRACK_A, liked: true });

    mockUseLikedSongs.mockReturnValue({ data: [TRACK_A] } as never);
    await rerender(screenTree());
    expect(getByTestId('player.like').props.accessibilityLabel).toBe('Unlike');
    expect(getByTestId('player.like').props.accessibilityState).toMatchObject({
      selected: true,
    });
    await fireEvent.press(getByTestId('player.like'));
    expect(mutate).toHaveBeenLastCalledWith({ track: TRACK_A, liked: false });
  });

  it('likes on center double tap and seeks on edge double tap of the artwork', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId } = await render(screenTree());
    const artwork = getByTestId('player.artworkTouch');
    const now = jest.spyOn(Date, 'now').mockReturnValue(1000);

    await fireEvent.press(artwork, { nativeEvent: { locationX: 170 } });
    await fireEvent.press(artwork, { nativeEvent: { locationX: 170 } });
    expect(mutate).toHaveBeenCalledWith({ track: TRACK_A, liked: true });

    await fireEvent.press(artwork, { nativeEvent: { locationX: 330 } });
    await fireEvent.press(artwork, { nativeEvent: { locationX: 330 } });
    expect(usePlayerStore.getState().positionMs).toBe(5000);
    expect(getByTestId('player.seekFeedback').props.children).toBeTruthy();

    await fireEvent.press(artwork, { nativeEvent: { locationX: 5 } });
    await fireEvent.press(artwork, { nativeEvent: { locationX: 5 } });
    expect(usePlayerStore.getState().positionMs).toBe(0);
    now.mockRestore();
  });

  it('opens the track options menu from the header', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId } = await render(screenTree());

    await fireEvent.press(getByTestId('player.moreButton'));
    expect(getByTestId('trackMenu.sheet')).toBeTruthy();
    expect(getByTestId('trackMenu.share')).toBeTruthy();
    expect(getByTestId('player.moreButton')).toBeTruthy();
  });

  it('opens the queue tab and switches tracks from it', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B], 0);
    const { getByTestId, getByText, queryByTestId } = await render(
      screenTree(),
    );

    await fireEvent.press(getByTestId('player.queueButton'));
    expect(getByTestId('queuePanel.root')).toBeTruthy();
    expect(getByText('Up next')).toBeTruthy();
    expect(getByText('Playing queue')).toBeTruthy();
    expect(queryByTestId('player.queueButton')).toBeNull();

    await fireEvent.press(getByTestId('queue.row.1.main'));
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(getByTestId('queuePanel.root')).toBeTruthy();

    await fireEvent.press(getByTestId('player.close'));
    expect(queryByTestId('queuePanel.root')).toBeNull();
    expect(getByTestId('player.title').props.children).toBe('Aerodynamic');
    expect(getByText('Now Playing')).toBeTruthy();
  });

  it('opens the sleep timer sheet and updates the active label', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId, queryByTestId } = await render(screenTree());

    expect(getByTestId('player.sleepTimer').props.accessibilityLabel).toBe(
      'Sleep timer',
    );
    await fireEvent.press(getByTestId('player.sleepTimer'));
    expect(getByTestId('sleepTimer.sheet')).toBeTruthy();

    await fireEvent.press(getByTestId('sleepTimer.option.15'));
    expect(usePlayerStore.getState().sleepTimerMinutes).toBe(15);
    expect(queryByTestId('sleepTimer.sheet')).toBeNull();
    expect(getByTestId('player.sleepTimer').props.accessibilityLabel).toBe(
      'Sleep timer, 15 minutes',
    );
    expect(getByTestId('player.sleepTimer').props.accessibilityState).toMatchObject(
      { selected: true },
    );

    await fireEvent.press(getByTestId('player.sleepTimer'));
    await fireEvent.press(getByTestId('sleepTimer.option.off'));
    expect(usePlayerStore.getState().sleepTimerMinutes).toBeNull();
    expect(getByTestId('player.sleepTimer').props.accessibilityLabel).toBe(
      'Sleep timer',
    );
  });
});
