import { act, renderHook } from '@testing-library/react-native';

import { usePlayerProgressStub } from '@/hooks/player/usePlayerProgressStub';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import type { GeneratedTrack } from '@/types/library/library.types';

function track(name: string, durationMs: number | null): GeneratedTrack {
  return {
    name,
    artist: `${name} artist`,
    url: `https://www.youtube.com/watch?v=${name}`,
    durationMs,
  };
}

const SHORT_A = track('short-a', 1800);
const SHORT_B = track('short-b', 1200);
const LONG = track('long', 240000);
const UNKNOWN = track('unknown', null);

describe('usePlayerProgressStub', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetPlayerStoreForTests();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('advances while playing and stops when paused', async () => {
    const { unmount } = await renderHook(() => usePlayerProgressStub());
    await act(async () => {
      usePlayerStore.getState().playQueue([LONG], 0);
    });

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(usePlayerStore.getState().positionMs).toBe(1000);

    await act(async () => {
      usePlayerStore.getState().pause();
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(usePlayerStore.getState().positionMs).toBe(1000);
    await unmount();
  });

  it('moves to the next track when the current track ends', async () => {
    const { unmount } = await renderHook(() => usePlayerProgressStub());
    await act(async () => {
      usePlayerStore.getState().playQueue([SHORT_A, SHORT_B], 0);
      usePlayerStore.getState().seekTo(1600);
    });

    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(usePlayerStore.getState()).toMatchObject({
      currentIndex: 1,
      positionMs: 0,
      isPlaying: true,
      durationMs: 1200,
    });
    await unmount();
  });

  it('stops at the end of the last track when repeat is off', async () => {
    const { unmount } = await renderHook(() => usePlayerProgressStub());
    await act(async () => {
      usePlayerStore.getState().playQueue([SHORT_A], 0);
      usePlayerStore.getState().seekTo(1600);
    });

    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(usePlayerStore.getState()).toMatchObject({
      currentIndex: 0,
      positionMs: 0,
      isPlaying: false,
    });
    await unmount();
  });

  it('restarts the same track with repeat one', async () => {
    const { unmount } = await renderHook(() => usePlayerProgressStub());
    await act(async () => {
      usePlayerStore.getState().playQueue([SHORT_A], 0);
      usePlayerStore.getState().cycleRepeat();
      usePlayerStore.getState().cycleRepeat();
      usePlayerStore.getState().seekTo(1600);
    });

    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(usePlayerStore.getState()).toMatchObject({
      repeatMode: 'one',
      currentIndex: 0,
      positionMs: 0,
      isPlaying: true,
    });

    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(usePlayerStore.getState().positionMs).toBe(500);
    await unmount();
  });

  it('does not advance unknown durations and clears the timer on unmount', async () => {
    const first = await renderHook(() => usePlayerProgressStub());
    await act(async () => {
      usePlayerStore.getState().playQueue([UNKNOWN], 0);
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(usePlayerStore.getState().positionMs).toBe(0);
    await first.unmount();

    const second = await renderHook(() => usePlayerProgressStub());
    await act(async () => {
      usePlayerStore.getState().playQueue([LONG], 0);
    });
    await second.unmount();
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(usePlayerStore.getState().positionMs).toBe(0);
  });
});
