import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { QueuePanel } from '@/features/queue/QueuePanel';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import { ThemeProvider } from '@/theme/provider/ThemeProvider';
import type { GeneratedTrack } from '@/types/library/library.types';

function track(name: string, durationMs: number): GeneratedTrack {
  return {
    name,
    artist: `${name} artist`,
    artworkUrl: `https://example.com/${name}.jpg`,
    url: `https://www.youtube.com/watch?v=${name}`,
    durationMs,
  };
}

const TRACK_A = track('track-a', 200000);
const TRACK_B = track('track-b', 210000);
const TRACK_C = track('track-c', 220000);

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderPanel(screen: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider initialTheme="dark">{screen}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('QueuePanel', () => {
  beforeEach(() => {
    resetPlayerStoreForTests();
  });

  it('shows an empty state and singular count for an empty queue', async () => {
    const onClose = jest.fn();
    const { getByTestId, getByText } = await renderPanel(
      <QueuePanel onClose={onClose} />,
    );

    expect(getByText('Up next')).toBeTruthy();
    expect(getByTestId('queue.count').props.children).toBe('0 songs');
    expect(getByTestId('queue.empty')).toBeTruthy();
    expect(getByText('Queue is empty')).toBeTruthy();
  });

  it('lists tracks, marks the current track, and selects a row', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    const onClose = jest.fn();
    const { getByTestId, queryByTestId, getByText } = await renderPanel(
      <QueuePanel onClose={onClose} />,
    );

    expect(getByTestId('queue.count').props.children).toBe('3 songs');
    expect(getByTestId('queue.list')).toBeTruthy();
    expect(getByText('track-b artist')).toBeTruthy();
    expect(queryByTestId('queue.current.0')).toBeNull();
    expect(getByTestId('queue.current.1')).toBeTruthy();
    expect(queryByTestId('queue.current.2')).toBeNull();
    expect(
      getByTestId('queue.row.1.main').props.accessibilityState.selected,
    ).toBe(true);
    expect(
      getByTestId('queue.row.0.main').props.accessibilityState.selected,
    ).toBe(false);

    await fireEvent.press(getByTestId('queue.row.0.main'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(usePlayerStore.getState()).toMatchObject({
      currentIndex: 0,
      isPlaying: true,
      positionMs: 0,
      durationMs: 200000,
    });
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-a',
      'track-b',
      'track-c',
    ]);
  });

  it('reorders tracks and keeps the current track stable', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    const onClose = jest.fn();
    const { getByTestId } = await renderPanel(<QueuePanel onClose={onClose} />);

    expect(getByTestId('queue.moveUp.0').props.accessibilityState.disabled).toBe(
      true,
    );
    expect(
      getByTestId('queue.moveDown.2').props.accessibilityState.disabled,
    ).toBe(true);

    await fireEvent.press(getByTestId('queue.moveDown.0'));
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-b',
      'track-a',
      'track-c',
    ]);
    expect(
      usePlayerStore.getState().queue[usePlayerStore.getState().currentIndex]
        .name,
    ).toBe('track-b');

    await fireEvent.press(getByTestId('queue.moveUp.2'));
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-b',
      'track-c',
      'track-a',
    ]);
    expect(
      usePlayerStore.getState().queue[usePlayerStore.getState().currentIndex]
        .name,
    ).toBe('track-b');

    await fireEvent.press(getByTestId('queue.moveUp.0'));
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-b',
      'track-c',
      'track-a',
    ]);
  });

  it('removes tracks including the current one and shows empty after the last', async () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    const onClose = jest.fn();
    const { getByTestId, queryByTestId } = await renderPanel(
      <QueuePanel onClose={onClose} />,
    );

    await fireEvent.press(getByTestId('queue.remove.1'));
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-a',
      'track-c',
    ]);
    expect(usePlayerStore.getState()).toMatchObject({
      currentIndex: 1,
      positionMs: 0,
      durationMs: 220000,
      isPlaying: true,
    });

    await fireEvent.press(getByTestId('queue.remove.0'));
    expect(usePlayerStore.getState().queue.map((item) => item.name)).toEqual([
      'track-c',
    ]);
    expect(usePlayerStore.getState().currentIndex).toBe(0);

    await fireEvent.press(getByTestId('queue.remove.0'));
    expect(usePlayerStore.getState().queue).toEqual([]);
    expect(getByTestId('queue.empty')).toBeTruthy();
    expect(queryByTestId('queue.list')).toBeNull();
    expect(getByTestId('queue.count').props.children).toBe('0 songs');
  });

  it('uses a singular count for one queued track', async () => {
    usePlayerStore.getState().playQueue([TRACK_A], 0);
    const { getByTestId } = await renderPanel(
      <QueuePanel onClose={jest.fn()} />,
    );
    expect(getByTestId('queue.count').props.children).toBe('1 song');
  });
});
