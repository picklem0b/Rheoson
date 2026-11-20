import type { Track } from "@music/providers";

import { readPreferences } from "./preferences";
import { rememberRecentTrack } from "./recentTracks";

export type RepeatMode = "off" | "all" | "one";

export type PlayerState = {
  /** The track loaded into the player, playing or not. */
  track: Track | null;
  /** Everything reachable with next/previous, in the order it was played from. */
  queue: Track[];
  /** Where `track` sits in `queue`. */
  index: number;
  playingId: string | null;
  loadingId: string | null;
  error: string | null;
  shuffle: boolean;
  repeat: RepeatMode;
};

export const idlePlayerState: PlayerState = {
  track: null,
  queue: [],
  index: -1,
  playingId: null,
  loadingId: null,
  error: null,
  shuffle: false,
  repeat: "off",
};

let state: PlayerState = idlePlayerState;
let audio: HTMLAudioElement | null = null;
let playToken = 0;
const listeners = new Set<() => void>();

function emit(next: PlayerState): void {
  state = next;

  for (const listener of listeners) {
    listener();
  }
}

export function subscribeToPlayer(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getPlayerSnapshot(): PlayerState {
  return state;
}

export async function nextTrack(): Promise<void> {
  const { queue, index } = state;

  if (queue.length === 0) {
    return;
  }

  let next = index + 1;

  if (state.shuffle && queue.length > 1) {
    do {
      next = Math.floor(Math.random() * queue.length);
    } while (next === index);
  } else if (next >= queue.length && state.repeat === "all") {
    next = 0;
  }

  const target = queue[next];

  if (!target) {
    element().pause();
    emit({ ...state, playingId: null });
    return;
  }

  await loadAndPlay(target, queue, next);
}

function handleEnded(): void {
  if (state.repeat === "one") {
    const player = element();
    player.currentTime = 0;
    void player.play();
    return;
  }

  /* The autoplay setting decides whether a finished track rolls on by itself. */
  if (!readPreferences().autoplay) {
    emit({ ...state, playingId: null });
    return;
  }

  void nextTrack();
}

function element(): HTMLAudioElement {
  if (audio) {
    return audio;
  }

  audio = new Audio();
  audio.preload = "none";
  audio.addEventListener("ended", handleEnded);
  audio.addEventListener("error", () =>
    emit({ ...state, playingId: null, loadingId: null, error: "That stream could not be played." }),
  );

  return audio;
}

/** Read straight from the element: progress changes far too often for the store. */
export function getPlaybackProgress(): { position: number; duration: number } {
  if (!audio) {
    return { position: 0, duration: 0 };
  }

  return {
    position: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
    duration: Number.isFinite(audio.duration) ? audio.duration : 0,
  };
}

export function seekTo(seconds: number): void {
  if (!audio || !Number.isFinite(seconds)) {
    return;
  }

  const ceiling = Number.isFinite(audio.duration) ? audio.duration : seconds;

  audio.currentTime = Math.min(Math.max(0, seconds), Math.max(0, ceiling));
}

async function resolveStreamUrl(track: Track): Promise<string | null> {
  if (track.streamUrl) {
    return track.streamUrl;
  }

  const response = await fetch(`/api/track/${track.id}`);

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json().catch(() => null)) as { track?: Track } | null;

  return payload?.track?.streamUrl ?? null;
}

async function loadAndPlay(track: Track, queue: Track[], index: number): Promise<void> {
  const token = ++playToken;
  const player = element();

  player.pause();
  emit({ ...state, track, queue, index, playingId: null, loadingId: track.id, error: null });

  try {
    const url = await resolveStreamUrl(track);

    if (token !== playToken) {
      return;
    }

    if (!url) {
      throw new Error("This track has no playable stream.");
    }

    player.src = url;
    await player.play();

    /* A newer request already took over: its state owns the player now. */
    if (token !== playToken) {
      return;
    }

    emit({ ...state, track, queue, index, playingId: track.id, loadingId: null, error: null });
    rememberRecentTrack(track);
  } catch (cause) {
    if (token !== playToken) {
      return;
    }

    emit({
      ...state,
      track,
      queue,
      index,
      playingId: null,
      loadingId: null,
      error: cause instanceof Error ? cause.message : "That track could not be played.",
    });
  }
}

function queueFor(track: Track, context?: Track[]): Track[] {
  if (context && context.length > 0) {
    return context;
  }

  if (state.queue.some((item) => item.id === track.id)) {
    return state.queue;
  }

  return [track];
}

/**
 * One track at a time: starting another replaces whatever was playing.
 * `context` is the row or list the track was picked from — it becomes the
 * queue, so next/previous walk the list the listener was looking at.
 */
export async function toggleTrack(track: Track, context?: Track[]): Promise<void> {
  if (state.track?.id === track.id) {
    if (state.playingId === track.id) {
      element().pause();
      emit({ ...state, playingId: null });
      return;
    }

    /* Paused: the source is still loaded, so resume instead of refetching. */
    const player = element();

    if (player.src) {
      try {
        await player.play();
        emit({ ...state, playingId: track.id, loadingId: null, error: null });
      } catch {
        emit({ ...state, playingId: null, error: "That stream could not be played." });
      }

      return;
    }
  }

  const queue = queueFor(track, context);
  const index = queue.findIndex((item) => item.id === track.id);

  await loadAndPlay(track, queue, index);
}

/** Play all from the top of a list, without toggling the current track off. */
export function playQueue(tracks: Track[], startIndex = 0): void {
  const track = tracks[startIndex];

  if (!track) {
    return;
  }

  if (state.track?.id === track.id) {
    emit({ ...state, queue: tracks, index: startIndex });

    if (state.playingId !== track.id) {
      void toggleTrack(track);
    }

    return;
  }

  void loadAndPlay(track, tracks, startIndex);
}

/** The bar's own button: resume or pause whatever it is holding. */
export async function togglePlayback(): Promise<void> {
  const track = state.track;

  if (!track) {
    return;
  }

  await toggleTrack(track);
}

export function previousTrack(): void {
  if (audio && audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }

  const { queue, index } = state;

  if (queue.length === 0) {
    return;
  }

  const previous = index - 1 >= 0 ? index - 1 : state.repeat === "all" ? queue.length - 1 : 0;
  const track = queue[previous];

  if (track) {
    void loadAndPlay(track, queue, previous);
  }
}

export function jumpToQueueItem(index: number): void {
  const track = state.queue[index];

  if (track) {
    void loadAndPlay(track, state.queue, index);
  }
}

export function toggleShuffle(): void {
  emit({ ...state, shuffle: !state.shuffle });
}

export function cycleRepeat(): void {
  const next: RepeatMode = state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off";

  emit({ ...state, repeat: next });
}

export function stopPlayback(): void {
  playToken += 1;
  audio?.pause();

  if (audio) {
    audio.removeAttribute("src");
    audio.load();
  }

  emit({ ...idlePlayerState, shuffle: state.shuffle, repeat: state.repeat });
}
