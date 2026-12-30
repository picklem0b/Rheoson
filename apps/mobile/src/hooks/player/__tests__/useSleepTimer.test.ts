import { act, renderHook } from '@testing-library/react-native';

import { useSleepTimer } from '@/hooks/player/useSleepTimer';
import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import type { GeneratedTrack } from '@/types/library/library.types';

const TRACK: GeneratedTrack = {
  name: 'One More Time',
  artist: 'Daft Punk',
  url: 'https://www.youtube.com/watch?v=track000001',
  durationMs: 240000,
};

describe('useSleepTimer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    resetPlayerStoreForTests();
    usePlayerStore.getState().playQueue([TRACK], 0);
  });

  afterEach(() => {
    resetPlayerStoreForTests();
    jest.useRealTimers();
  });

  it('pauses playback and clears the timer when it ends', async () => {
    const { unmount } = await renderHook(() => useSleepTimer());
    await act(async () => {
      usePlayerStore.getState().startSleepTimer(5);
    });

    await act(async () => {
      jest.advanceTimersByTime(5 * 60_000 - 1);
    });
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(usePlayerStore.getState().sleepTimerMinutes).toBe(5);

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(usePlayerStore.getState()).toMatchObject({
      isPlaying: false,
      sleepTimerMinutes: null,
      sleepTimerEndsAtMillis: null,
    });
    await unmount();
  });

  it('restarts the countdown when a new timer is set', async () => {
    const { unmount } = await renderHook(() => useSleepTimer());
    await act(async () => {
      usePlayerStore.getState().startSleepTimer(10);
    });
    await act(async () => {
      jest.advanceTimersByTime(3 * 60_000);
    });
    await act(async () => {
      usePlayerStore.getState().startSleepTimer(5);
    });

    await act(async () => {
      jest.advanceTimersByTime(5 * 60_000);
    });
    expect(usePlayerStore.getState()).toMatchObject({
      isPlaying: false,
      sleepTimerMinutes: null,
    });
    await unmount();
  });

  it('cancels the timeout on unmount', async () => {
    usePlayerStore.getState().startSleepTimer(2);
    const { unmount } = await renderHook(() => useSleepTimer());
    await unmount();

    await act(async () => {
      jest.advanceTimersByTime(2 * 60_000);
    });
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    expect(usePlayerStore.getState().sleepTimerMinutes).toBe(2);
  });

  it('finishes an already-expired timer immediately', async () => {
    usePlayerStore.getState().startSleepTimer(5);
    jest.setSystemTime(Date.now() + 6 * 60_000);
    const { unmount } = await renderHook(() => useSleepTimer());

    await act(async () => {
      jest.advanceTimersByTime(0);
    });
    expect(usePlayerStore.getState()).toMatchObject({
      isPlaying: false,
      sleepTimerMinutes: null,
    });
    await unmount();
  });
});
