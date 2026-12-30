import { act, fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MiniPlayer } from '@/features/player/MiniPlayer';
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
let mockPathname = '/';
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  usePathname: () => mockPathname,
}));

const TRACK_A: GeneratedTrack = {
  name: 'One More Time',
  artist: 'Daft Punk',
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

function renderPlayer(screen: ReactElement = <MiniPlayer />) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('MiniPlayer', () => {
  beforeEach(() => {
    resetPlayerStoreForTests();
    mockPathname = '/';
    mockRouter.push.mockReset();
  });

  it('renders nothing when the queue is empty', async () => {
    const { queryByTestId } = await renderPlayer();
    expect(queryByTestId('miniPlayer.root')).toBeNull();
  });

  it('renders the current track, controls playback, and expands', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B], 0);
    const { getByTestId, getByText } = await renderPlayer();

    expect(getByTestId('miniPlayer.root')).toBeTruthy();
    expect(getByText('One More Time')).toBeTruthy();
    expect(getByText('Daft Punk')).toBeTruthy();
    expect(getByTestId('miniPlayer.artwork')).toBeTruthy();
    expect(getByTestId('miniPlayer.progressFill').props.style.width).toBe('0%');

    await fireEvent.press(getByTestId('miniPlayer.playPause'));
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    expect(getByTestId('miniPlayer.playPause').props.accessibilityLabel).toBe(
      'Play',
    );

    await fireEvent.press(getByTestId('miniPlayer.playPause'));
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    await act(async () => {
      usePlayerStore.getState().seekTo(160000);
    });
    expect(getByTestId('miniPlayer.progressFill').props.style.width).toBe('50%');
    expect(getByTestId('miniPlayer.progress').props.accessibilityValue).toEqual({
      min: 0,
      max: 320000,
      now: 160000,
    });

    await fireEvent.press(getByTestId('miniPlayer.next'));
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    expect(getByText('Aerodynamic')).toBeTruthy();

    await fireEvent.press(getByTestId('miniPlayer.expand'));
    expect(mockRouter.push).toHaveBeenCalledWith('/player');
  });

  it('disables next for a single track queue', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId } = await renderPlayer();

    expect(getByTestId('miniPlayer.next').props.accessibilityState.disabled).toBe(
      true,
    );
    await fireEvent.press(getByTestId('miniPlayer.next'));
    expect(usePlayerStore.getState().currentIndex).toBe(0);
  });

  it('hides on the full player route and closes when the queue empties', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    mockPathname = '/player';
    const hidden = await renderPlayer();
    expect(hidden.queryByTestId('miniPlayer.root')).toBeNull();
    await hidden.unmount();

    mockPathname = '/';
    const visible = await renderPlayer();
    expect(visible.getByTestId('miniPlayer.root')).toBeTruthy();
    await act(async () => {
      usePlayerStore.getState().removeFromQueue(0);
    });
    expect(visible.queryByTestId('miniPlayer.root')).toBeNull();
    await visible.unmount();
  });

  it('handles unknown duration without dividing by zero', async () => {
    usePlayerStore.getState().playQueue(
      [{ ...TRACK_A, durationMs: null }],
      0,
    );
    const { getByTestId, unmount } = await renderPlayer();
    expect(getByTestId('miniPlayer.progressFill').props.style.width).toBe('0%');
    await unmount();
  });
});
