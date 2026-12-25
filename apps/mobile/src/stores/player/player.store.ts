/**
 * Engine-free player store used by the Phase 4/5 UI.
 * Move 11 swaps the adapter underneath while screens and menus keep calling
 * these actions. Queue edits, repeat/shuffle, seek, and sleep timer state live
 * here so every player surface reads one source of truth.
 */
import { create } from 'zustand';

import type { GeneratedTrack } from '@/types/library/library.types';

export type RepeatMode = 'off' | 'all' | 'one';

export interface PlayerStateData {
  queue: GeneratedTrack[];
  currentIndex: number;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  repeatMode: RepeatMode;
  shuffleEnabled: boolean;
  queueLocked: boolean;
  sleepTimerMinutes: number | null;
  sleepTimerEndsAtMillis: number | null;
}

export interface PlayerStore extends PlayerStateData {
  playQueue: (tracks: GeneratedTrack[], startIndex?: number) => void;
  playTrack: (track: GeneratedTrack) => void;
  playNext: (track: GeneratedTrack) => void;
  addToQueue: (track: GeneratedTrack) => void;
  togglePlay: () => void;
  play: () => void;
  pause: () => void;
  seekTo: (positionMs: number) => void;
  next: () => void;
  previous: () => void;
  handleTrackEnded: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  removeFromQueue: (index: number) => void;
  insertIntoQueue: (index: number, track: GeneratedTrack) => void;
  clearQueueKeepCurrent: () => void;
  toggleQueueLocked: () => void;
  stopAndClear: () => void;
  startSleepTimer: (minutes: number) => void;
  clearSleepTimer: () => void;
}

export const INITIAL_PLAYER_STATE: PlayerStateData = {
  queue: [],
  currentIndex: -1,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  repeatMode: 'off',
  shuffleEnabled: false,
  queueLocked: false,
  sleepTimerMinutes: null,
  sleepTimerEndsAtMillis: null,
};

function durationOf(track: GeneratedTrack | undefined): number {
  return track?.durationMs && track.durationMs > 0 ? track.durationMs : 0;
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  ...INITIAL_PLAYER_STATE,

  playQueue: (tracks, startIndex = 0) => {
    if (tracks.length === 0) {
      set({
        queue: [],
        currentIndex: -1,
        isPlaying: false,
        positionMs: 0,
        durationMs: 0,
      });
      return;
    }
    const index = Math.min(Math.max(0, startIndex), tracks.length - 1);
    set({
      queue: tracks.slice(),
      currentIndex: index,
      isPlaying: true,
      positionMs: 0,
      durationMs: durationOf(tracks[index]),
    });
  },

  playTrack: (track) => {
    get().playQueue([track], 0);
  },

  playNext: (track) => {
    const { queue, currentIndex } = get();
    if (queue.length === 0 || currentIndex < 0) {
      get().playQueue([track], 0);
      return;
    }
    const insertAt = currentIndex + 1;
    set({
      queue: [
        ...queue.slice(0, insertAt),
        track,
        ...queue.slice(insertAt),
      ],
    });
  },

  addToQueue: (track) => {
    const { queue, currentIndex } = get();
    if (queue.length === 0 || currentIndex < 0) {
      set({
        queue: [track],
        currentIndex: 0,
        isPlaying: false,
        positionMs: 0,
        durationMs: durationOf(track),
      });
      return;
    }
    set({ queue: [...queue, track] });
  },

  togglePlay: () => {
    const { queue, currentIndex, isPlaying } = get();
    if (queue.length === 0 || currentIndex < 0) {
      return;
    }
    set({ isPlaying: !isPlaying });
  },

  play: () => {
    const { queue, currentIndex } = get();
    if (queue.length === 0 || currentIndex < 0) {
      return;
    }
    set({ isPlaying: true });
  },

  pause: () => {
    set({ isPlaying: false });
  },

  seekTo: (positionMs) => {
    const { durationMs } = get();
    const clamped =
      durationMs > 0
        ? Math.min(Math.max(0, positionMs), durationMs)
        : Math.max(0, positionMs);
    set({ positionMs: clamped });
  },

  next: () => {
    const { queue, currentIndex, repeatMode, shuffleEnabled } = get();
    if (queue.length === 0 || currentIndex < 0) {
      return;
    }
    let nextIndex: number;
    if (shuffleEnabled && queue.length > 1) {
      const offset = 1 + Math.floor(Math.random() * (queue.length - 1));
      nextIndex = (currentIndex + offset) % queue.length;
    } else if (currentIndex < queue.length - 1) {
      nextIndex = currentIndex + 1;
    } else if (repeatMode === 'all') {
      nextIndex = 0;
    } else {
      set({ isPlaying: false, positionMs: 0 });
      return;
    }
    set({
      currentIndex: nextIndex,
      isPlaying: true,
      positionMs: 0,
      durationMs: durationOf(queue[nextIndex]),
    });
  },

  previous: () => {
    const { queue, currentIndex, positionMs, repeatMode } = get();
    if (queue.length === 0 || currentIndex < 0) {
      return;
    }
    if (positionMs > 3000) {
      set({ positionMs: 0 });
      return;
    }
    let prevIndex: number;
    if (currentIndex > 0) {
      prevIndex = currentIndex - 1;
    } else if (repeatMode === 'all') {
      prevIndex = queue.length - 1;
    } else {
      set({ positionMs: 0 });
      return;
    }
    set({
      currentIndex: prevIndex,
      positionMs: 0,
      durationMs: durationOf(queue[prevIndex]),
      isPlaying: true,
    });
  },

  handleTrackEnded: () => {
    if (get().repeatMode === 'one') {
      set({ positionMs: 0, isPlaying: true });
      return;
    }
    get().next();
  },

  toggleShuffle: () => {
    set((state) => ({ shuffleEnabled: !state.shuffleEnabled }));
  },

  cycleRepeat: () => {
    set((state) => ({
      repeatMode:
        state.repeatMode === 'off'
          ? 'all'
          : state.repeatMode === 'all'
            ? 'one'
            : 'off',
    }));
  },

  reorderQueue: (fromIndex, toIndex) => {
    const { queue, currentIndex } = get();
    if (
      fromIndex < 0 ||
      fromIndex >= queue.length ||
      toIndex < 0 ||
      toIndex >= queue.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const next = queue.slice();
    const [moved] = next.splice(fromIndex, 1);
    if (!moved) {
      return;
    }
    next.splice(toIndex, 0, moved);
    let nextIndex = currentIndex;
    if (currentIndex === fromIndex) {
      nextIndex = toIndex;
    } else if (fromIndex < currentIndex && toIndex >= currentIndex) {
      nextIndex = currentIndex - 1;
    } else if (fromIndex > currentIndex && toIndex <= currentIndex) {
      nextIndex = currentIndex + 1;
    }
    set({ queue: next, currentIndex: nextIndex });
  },

  removeFromQueue: (index) => {
    const { queue, currentIndex } = get();
    if (index < 0 || index >= queue.length) {
      return;
    }
    const next = queue.filter((_, trackIndex) => trackIndex !== index);
    if (next.length === 0) {
      set({
        queue: [],
        currentIndex: -1,
        isPlaying: false,
        positionMs: 0,
        durationMs: 0,
      });
      return;
    }
    let nextIndex = currentIndex;
    if (index < currentIndex) {
      nextIndex = currentIndex - 1;
    } else if (index === currentIndex) {
      nextIndex = Math.min(currentIndex, next.length - 1);
    }
    const currentChanged = index === currentIndex;
    set({
      queue: next,
      currentIndex: nextIndex,
      ...(currentChanged
        ? { positionMs: 0, durationMs: durationOf(next[nextIndex]) }
        : {}),
    });
  },

  insertIntoQueue: (index, track) => {
    const { queue, currentIndex } = get();
    const insertAt = Math.min(Math.max(0, index), queue.length);
    if (queue.length === 0) {
      set({
        queue: [track],
        currentIndex: 0,
        positionMs: 0,
        durationMs: durationOf(track),
      });
      return;
    }
    const next = queue.slice();
    next.splice(insertAt, 0, track);
    set({
      queue: next,
      currentIndex: insertAt <= currentIndex ? currentIndex + 1 : currentIndex,
    });
  },

  clearQueueKeepCurrent: () => {
    const { queue, currentIndex, durationMs } = get();
    const current = queue[currentIndex];
    if (!current) {
      return;
    }
    set({
      queue: [current],
      currentIndex: 0,
      durationMs: durationMs > 0 ? durationMs : durationOf(current),
    });
  },

  toggleQueueLocked: () => {
    set((state) => ({ queueLocked: !state.queueLocked }));
  },

  stopAndClear: () => {
    set({
      queue: [],
      currentIndex: -1,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
    });
  },

  startSleepTimer: (minutes) => {
    if (!Number.isFinite(minutes) || minutes <= 0) {
      return;
    }
    set({
      sleepTimerMinutes: minutes,
      sleepTimerEndsAtMillis: Date.now() + minutes * 60_000,
    });
  },

  clearSleepTimer: () => {
    set({ sleepTimerMinutes: null, sleepTimerEndsAtMillis: null });
  },
}));

/** Resets all player state so tests stay isolated. */
export function resetPlayerStoreForTests(): void {
  usePlayerStore.setState({ ...INITIAL_PLAYER_STATE });
}
