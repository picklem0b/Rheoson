import {
  resetPlayerStoreForTests,
  usePlayerStore,
} from '@/stores/player/player.store';
import type { GeneratedTrack } from '@/types/library/library.types';

function track(name: string, durationMs: number | null = 180000): GeneratedTrack {
  return {
    name,
    artist: `${name} artist`,
    url: `https://music.youtube.com/watch?v=${name.padEnd(11, 'x').slice(0, 11)}`,
    durationMs,
  };
}

const TRACK_A = track('A');
const TRACK_B = track('B', 240000);
const TRACK_C = track('C');

describe('player store', () => {
  beforeEach(() => {
    resetPlayerStoreForTests();
  });

  it('starts a queue at the requested index and stops cleanly on an empty queue', () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B], 9);

    expect(usePlayerStore.getState()).toMatchObject({
      queue: [TRACK_A, TRACK_B],
      currentIndex: 1,
      isPlaying: true,
      positionMs: 0,
      durationMs: 240000,
    });

    usePlayerStore.getState().playQueue([]);
    expect(usePlayerStore.getState()).toMatchObject({
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      durationMs: 0,
    });

    usePlayerStore.getState().playTrack(TRACK_A);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A]);
    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });

  it('supports play next and add to queue with and without an active queue', () => {
    usePlayerStore.getState().addToQueue(TRACK_A);
    expect(usePlayerStore.getState()).toMatchObject({
      queue: [TRACK_A],
      currentIndex: 0,
      isPlaying: false,
      durationMs: 180000,
    });

    usePlayerStore.getState().playNext(TRACK_B);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A, TRACK_B]);

    usePlayerStore.getState().addToQueue(TRACK_C);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A, TRACK_B, TRACK_C]);

    resetPlayerStoreForTests();
    usePlayerStore.getState().playNext(TRACK_A);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A]);
    expect(usePlayerStore.getState().isPlaying).toBe(true);
  });

  it('toggles play, clamps seek, and ignores play on an empty queue', () => {
    usePlayerStore.getState().togglePlay();
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    usePlayerStore.getState().playQueue([TRACK_A], 0);
    usePlayerStore.getState().togglePlay();
    expect(usePlayerStore.getState().isPlaying).toBe(false);
    usePlayerStore.getState().play();
    expect(usePlayerStore.getState().isPlaying).toBe(true);
    usePlayerStore.getState().pause();
    expect(usePlayerStore.getState().isPlaying).toBe(false);

    usePlayerStore.getState().seekTo(50000);
    expect(usePlayerStore.getState().positionMs).toBe(50000);
    usePlayerStore.getState().seekTo(999999);
    expect(usePlayerStore.getState().positionMs).toBe(180000);
    usePlayerStore.getState().seekTo(-10);
    expect(usePlayerStore.getState().positionMs).toBe(0);
  });

  it('advances, wraps with repeat all, restarts with repeat one, and shuffles', () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 0);

    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentIndex).toBe(1);
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentIndex).toBe(2);
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState()).toMatchObject({
      currentIndex: 2,
      isPlaying: false,
      positionMs: 0,
    });

    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('all');
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentIndex).toBe(0);
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    usePlayerStore.getState().seekTo(5000);
    usePlayerStore.getState().previous();
    expect(usePlayerStore.getState().positionMs).toBe(0);
    expect(usePlayerStore.getState().currentIndex).toBe(0);

    usePlayerStore.getState().previous();
    expect(usePlayerStore.getState().currentIndex).toBe(2);

    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('one');
    usePlayerStore.getState().handleTrackEnded();
    expect(usePlayerStore.getState()).toMatchObject({
      currentIndex: 2,
      positionMs: 0,
      isPlaying: true,
    });

    usePlayerStore.getState().cycleRepeat();
    expect(usePlayerStore.getState().repeatMode).toBe('off');
    usePlayerStore.getState().seekTo(4000);
    usePlayerStore.getState().previous();
    expect(usePlayerStore.getState().positionMs).toBe(0);
    expect(usePlayerStore.getState().currentIndex).toBe(2);
    usePlayerStore.getState().previous();
    expect(usePlayerStore.getState().currentIndex).toBe(1);

    const random = jest.spyOn(Math, 'random').mockReturnValue(0.4);
    usePlayerStore.getState().toggleShuffle();
    expect(usePlayerStore.getState().shuffleEnabled).toBe(true);
    usePlayerStore.getState().next();
    expect(usePlayerStore.getState().currentIndex).not.toBe(1);
    random.mockRestore();
  });

  it('reorders without changing the current track and removes safely', () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);

    usePlayerStore.getState().reorderQueue(2, 0);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_C, TRACK_A, TRACK_B]);
    expect(usePlayerStore.getState().queue[usePlayerStore.getState().currentIndex]).toEqual(
      TRACK_B,
    );

    usePlayerStore.getState().reorderQueue(0, 2);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A, TRACK_B, TRACK_C]);
    expect(usePlayerStore.getState().queue[usePlayerStore.getState().currentIndex]).toEqual(
      TRACK_B,
    );

    usePlayerStore.getState().reorderQueue(0, 0);
    usePlayerStore.getState().reorderQueue(-1, 2);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_A, TRACK_B, TRACK_C]);

    usePlayerStore.getState().removeFromQueue(0);
    expect(usePlayerStore.getState().queue).toEqual([TRACK_B, TRACK_C]);
    expect(usePlayerStore.getState().currentIndex).toBe(0);

    usePlayerStore.getState().removeFromQueue(0);
    expect(usePlayerStore.getState()).toMatchObject({
      queue: [TRACK_C],
      currentIndex: 0,
      positionMs: 0,
      durationMs: 180000,
    });

    usePlayerStore.getState().removeFromQueue(0);
    expect(usePlayerStore.getState()).toMatchObject({
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      durationMs: 0,
    });
    usePlayerStore.getState().removeFromQueue(5);
  });

  it('inserts into the queue, clears upcoming songs, and toggles the lock', () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B, TRACK_C], 1);
    usePlayerStore.getState().insertIntoQueue(0, TRACK_C);
    expect(usePlayerStore.getState().queue).toEqual([
      TRACK_C,
      TRACK_A,
      TRACK_B,
      TRACK_C,
    ]);
    expect(usePlayerStore.getState().currentIndex).toBe(2);
    expect(
      usePlayerStore.getState().queue[usePlayerStore.getState().currentIndex],
    ).toEqual(TRACK_B);

    usePlayerStore.getState().insertIntoQueue(99, TRACK_A);
    expect(usePlayerStore.getState().queue).toHaveLength(5);
    expect(usePlayerStore.getState().currentIndex).toBe(2);

    usePlayerStore.getState().clearQueueKeepCurrent();
    expect(usePlayerStore.getState()).toMatchObject({
      queue: [TRACK_B],
      currentIndex: 0,
      durationMs: 240000,
    });

    usePlayerStore.getState().toggleQueueLocked();
    expect(usePlayerStore.getState().queueLocked).toBe(true);
    usePlayerStore.getState().toggleQueueLocked();
    expect(usePlayerStore.getState().queueLocked).toBe(false);

    resetPlayerStoreForTests();
    usePlayerStore.getState().clearQueueKeepCurrent();
    expect(usePlayerStore.getState().queue).toEqual([]);
    usePlayerStore.getState().insertIntoQueue(0, TRACK_A);
    expect(usePlayerStore.getState()).toMatchObject({
      queue: [TRACK_A],
      currentIndex: 0,
      durationMs: 180000,
    });
  });

  it('stops playback and clears the queue', () => {
    usePlayerStore.getState().playQueue([TRACK_A, TRACK_B], 1);
    usePlayerStore.getState().stopAndClear();

    expect(usePlayerStore.getState()).toMatchObject({
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
    });
  });

  it('sets and clears a sleep timer and rejects invalid minutes', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1000);
    usePlayerStore.getState().startSleepTimer(15);
    expect(usePlayerStore.getState()).toMatchObject({
      sleepTimerMinutes: 15,
      sleepTimerEndsAtMillis: 1000 + 15 * 60_000,
    });

    usePlayerStore.getState().clearSleepTimer();
    expect(usePlayerStore.getState()).toMatchObject({
      sleepTimerMinutes: null,
      sleepTimerEndsAtMillis: null,
    });

    usePlayerStore.getState().startSleepTimer(0);
    usePlayerStore.getState().startSleepTimer(Number.NaN);
    expect(usePlayerStore.getState().sleepTimerMinutes).toBeNull();
    now.mockRestore();
  });
});
