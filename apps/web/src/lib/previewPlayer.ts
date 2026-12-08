import type { Track } from "@music/providers";

import { captureEvent } from "./analytics";
import { getHiddenSnapshot } from "./hiddenTracks";
import { applyMediaSession, applyMediaSessionPosition } from "./mediaSession";
import { readPreferences } from "./preferences";
import { rememberRecentTrack } from "./recentTracks";

export type RepeatMode = "off" | "all" | "one";

export type PlayerState = {
  /** The track loaded into the player, playing or not. */
  track: Track | null;
  /** Everything reachable with next, in the order it was played from. */
  queue: Track[];
  /** Tracks played before this one, oldest first. Previous walks this, not the queue. */
  history: Track[];
  /** Where `track` sits in `queue`. */
  index: number;
  playingId: string | null;
  loadingId: string | null;
  error: string | null;
  shuffle: boolean;
  repeat: RepeatMode;
  /** 0–1, applied straight to the audio element. */
  volume: number;
  /** Playback speed, 0.5–2. Applied to the audio element. */
  rate: number;
  /** Sleep timer length in minutes, or null when it is off. */
  sleepMinutes: number | null;
  /** When the sleep timer pauses playback, in epoch ms. */
  sleepAt: number | null;
};

export const idlePlayerState: PlayerState = {
  track: null,
  queue: [],
  history: [],
  index: -1,
  playingId: null,
  loadingId: null,
  error: null,
  shuffle: false,
  repeat: "off",
  volume: 0.85,
  rate: 1,
  sleepMinutes: null,
  sleepAt: null,
};

export const playbackRates = [0.75, 1, 1.25, 1.5, 2] as const;
export const sleepLengths = [15, 30, 45, 60] as const;

const VOLUME_KEY = "rheoson-volume";
const QUEUE_KEY = "rheoson-queue";

type StoredQueue = {
  trackId: string | null;
  queue: Track[];
  shuffle: boolean;
  repeat: RepeatMode;
};

function isStoredTrack(value: unknown): value is Track {
  if (!value || typeof value !== "object") {
    return false;
  }

  const track = value as Partial<Track>;

  return (
    typeof track.id === "string" &&
    typeof track.title === "string" &&
    typeof track.artist === "string" &&
    typeof track.durationSeconds === "number" &&
    (track.provider === "audius" ||
      track.provider === "jamendo" ||
      track.provider === "deezer" ||
      track.provider === "itunes")
  );
}

/** The queue a reload lands in: same order, same position, same modes. */
function readStoredQueue(): Pick<
  PlayerState,
  "track" | "queue" | "index" | "shuffle" | "repeat"
> | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<StoredQueue>;

    if (!Array.isArray(parsed.queue)) {
      return null;
    }

    /* An empty queue is still worth restoring: shuffle and repeat were set
       before anything played and must survive the reload too. */
    const queue = parsed.queue.filter(isStoredTrack);
    const index = queue.findIndex((item) => item.id === parsed.trackId);

    return {
      track: index >= 0 ? (queue[index] ?? null) : null,
      queue,
      index,
      shuffle: parsed.shuffle === true,
      repeat:
        parsed.repeat === "all" || parsed.repeat === "one" ? parsed.repeat : ("off" as RepeatMode),
    };
  } catch {
    return null;
  }
}

function readStoredVolume(): number {
  if (typeof window === "undefined") {
    return idlePlayerState.volume;
  }

  try {
    const raw = window.localStorage.getItem(VOLUME_KEY);
    const value = raw === null ? Number.NaN : Number(raw);

    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : idlePlayerState.volume;
  } catch {
    return idlePlayerState.volume;
  }
}

let state: PlayerState = {
  ...idlePlayerState,
  volume: readStoredVolume(),
  ...(readStoredQueue() ?? {}),
};
let audio: HTMLAudioElement | null = null;
let playToken = 0;
let previewTimer: number | null = null;
let sleepTimer: number | null = null;
const listeners = new Set<() => void>();

function persistQueue(): void {
  if (typeof window === "undefined") {
    return;
  }

  const stored: StoredQueue = {
    trackId: state.track?.id ?? null,
    queue: state.queue,
    shuffle: state.shuffle,
    repeat: state.repeat,
  };

  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(stored));
  } catch {
    // The queue still plays this session.
  }
}

const mediaControls = {
  play: () => {
    if (!state.playingId) {
      void togglePlayback();
    }
  },
  pause: () => {
    if (state.playingId) {
      void togglePlayback();
    }
  },
  next: () => void nextTrack(),
  previous: () => previousTrack(),
  seek: (seconds: number) => seekTo(seconds),
  seekBy: (seconds: number) => seekTo(getPlaybackProgress().position + seconds),
  stop: () => stopPlayback(),
};

function emit(next: PlayerState): void {
  state = next;
  persistQueue();
  /* One call site keeps lock screens, headphone buttons and the app in step. */
  applyMediaSession(state, mediaControls);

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

function syncMediaSessionPosition(): void {
  if (!audio) {
    return;
  }

  applyMediaSessionPosition(
    Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
    Number.isFinite(audio.duration) ? audio.duration : 0,
    state.rate,
  );
}

function element(): HTMLAudioElement {
  if (audio) {
    return audio;
  }

  const player = new Audio();
  player.preload = "none";
  player.volume = state.volume;
  player.playbackRate = state.rate;
  player.addEventListener("ended", handleEnded);
  player.addEventListener("loadedmetadata", syncMediaSessionPosition);
  player.addEventListener("seeked", syncMediaSessionPosition);
  player.addEventListener("timeupdate", syncMediaSessionPosition);
  player.addEventListener("error", () =>
    emit({ ...state, playingId: null, loadingId: null, error: "That stream could not be played." }),
  );

  audio = player;

  return player;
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

  const response = await fetch(`/api/track/${track.id}?provider=${track.provider}`);

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json().catch(() => null)) as { track?: Track } | null;

  return payload?.track?.streamUrl ?? null;
}

function clearPreviewTimer(): void {
  if (previewTimer !== null) {
    window.clearTimeout(previewTimer);
    previewTimer = null;
  }
}

async function loadAndPlay(
  track: Track,
  queue: Track[],
  index: number,
  options: { history?: boolean } = {},
): Promise<void> {
  /* A hidden track cannot play anywhere: not from a row, a queue, a friend's
     message or an old deep link. It returns to the catalogue's rotation only
     once it is enabled again from its row menu. */
  if (getHiddenSnapshot().includes(track.id)) {
    emit({
      ...state,
      playingId: null,
      loadingId: null,
      error: "That track is hidden. Enable it from its ••• menu to play it.",
    });
    return;
  }

  clearPreviewTimer();

  const token = ++playToken;
  const player = element();

  /* Going back through history must not push the track you came from onto the
     history you are walking. */
  const history =
    options.history === false || !state.track || state.track.id === track.id
      ? state.history
      : [...state.history, state.track].slice(-50);

  player.pause();
  emit({
    ...state,
    track,
    queue,
    history,
    index,
    playingId: null,
    loadingId: track.id,
    error: null,
  });

  try {
    const url = await resolveStreamUrl(track);

    if (token !== playToken) {
      return;
    }

    if (!url) {
      throw new Error("This track has no playable stream.");
    }

    player.src = url;
    player.playbackRate = state.rate;
    await player.play();

    /* A newer request already took over: its state owns the player now. */
    if (token !== playToken) {
      return;
    }

    emit({
      ...state,
      track,
      queue,
      history,
      index,
      playingId: track.id,
      loadingId: null,
      error: null,
    });
    rememberRecentTrack(track);
    captureEvent("track_played", { trackId: track.id, provider: track.provider });
  } catch (cause) {
    if (token !== playToken) {
      return;
    }

    emit({
      ...state,
      track,
      queue,
      history,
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
  clearPreviewTimer();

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
  clearPreviewTimer();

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

/**
 * Start a limited preview: the same player, stopped after `seconds`. Discover
 * uses it so a swipe does not quietly play a whole catalogue track.
 */
export async function playPreview(
  track: Track,
  context: Track[] | undefined,
  seconds: number,
): Promise<void> {
  if (state.track?.id !== track.id || state.playingId !== track.id) {
    const queue = queueFor(track, context);
    const index = queue.findIndex((item) => item.id === track.id);

    await loadAndPlay(track, queue, index);
  }

  if (state.playingId !== track.id) {
    return;
  }

  clearPreviewTimer();

  const token = playToken;

  previewTimer = window.setTimeout(() => {
    previewTimer = null;

    if (token !== playToken || state.playingId !== track.id) {
      return;
    }

    audio?.pause();
    emit({ ...state, playingId: null });
  }, Math.max(5, seconds) * 1000);
}

/**
 * Pause without dropping what is loaded. Discover hides the shared player, so
 * arriving there has to silence a track that came in from another tab while
 * the queue and position stay put for the way back.
 */
export function pausePlayback(): void {
  clearPreviewTimer();

  const wasLoading = state.loadingId !== null;

  /* A load that is still resolving must not start on its own after this. */
  playToken += 1;
  audio?.pause();

  if (wasLoading && audio) {
    audio.removeAttribute("src");
    audio.load();
  }

  if (state.playingId !== null || wasLoading) {
    emit({ ...state, playingId: null, loadingId: null });
  }
}

/** The bar's own button: resume or pause whatever it is holding. */
export async function togglePlayback(): Promise<void> {
  const track = state.track;

  if (!track) {
    return;
  }

  await toggleTrack(track);
}

/**
 * Previous walks what you actually played, not the list you pressed play in.
 * A press inside the first three seconds steps back one track in history; after
 * that it restarts the current one, which is what the button promises.
 */
export function previousTrack(): void {
  if (audio && audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }

  const last = state.history[state.history.length - 1];

  if (last) {
    const history = state.history.slice(0, -1);
    const position = state.queue.findIndex((item) => item.id === last.id);

    emit({ ...state, history });

    void loadAndPlay(
      last,
      position >= 0 ? state.queue : [last, ...state.queue],
      Math.max(0, position),
      { history: false },
    );
    return;
  }

  /* Nothing played before this one: restart it rather than pretend. */
  if (audio && audio.currentTime > 0) {
    audio.currentTime = 0;
  }
}

/** Clear the played-back list without touching what is playing now. */
export function clearHistory(): void {
  emit({ ...state, history: [] });
}

export function jumpToHistoryItem(index: number): void {
  const track = state.history[index];

  if (!track) {
    return;
  }

  const history = state.history.slice(0, index);
  const position = state.queue.findIndex((item) => item.id === track.id);

  emit({ ...state, history });

  void loadAndPlay(
    track,
    position >= 0 ? state.queue : [track, ...state.queue],
    Math.max(0, position),
    { history: false },
  );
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

/** Playback speed: a podcast at 1.25×, a demo at 0.75×. */
export function setPlaybackRate(value: number): void {
  const next = Math.min(2, Math.max(0.5, Math.round(value * 100) / 100));

  if (audio) {
    audio.playbackRate = next;
  }

  emit({ ...state, rate: next });
}

/** Pause playback after a set number of minutes; null turns it off. */
export function setSleepTimer(minutes: number | null): void {
  if (sleepTimer !== null) {
    window.clearTimeout(sleepTimer);
    sleepTimer = null;
  }

  if (minutes === null) {
    emit({ ...state, sleepMinutes: null, sleepAt: null });
    return;
  }

  const sleepAt = Date.now() + minutes * 60_000;

  sleepTimer = window.setTimeout(() => {
    sleepTimer = null;
    audio?.pause();
    emit({ ...state, sleepMinutes: null, sleepAt: null, playingId: null });
  }, minutes * 60_000);

  emit({ ...state, sleepMinutes: minutes, sleepAt });
}

export function setVolume(value: number): void {
  const next = Math.min(1, Math.max(0, value));

  if (audio) {
    audio.volume = next;
  }

  emit({ ...state, volume: next });

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(VOLUME_KEY, String(next));
    } catch {
      // Volume still applies for this session.
    }
  }
}

/** Add a track to the end without disturbing what is playing. */
export function enqueueTrack(track: Track): void {
  if (getHiddenSnapshot().includes(track.id)) {
    return;
  }

  if (state.queue.length === 0) {
    void loadAndPlay(track, [track], 0);
    return;
  }

  emit({ ...state, queue: [...state.queue, track] });
}

/** Add a whole list to the end of the queue without interrupting playback. */
export function enqueueTracks(tracks: Track[]): void {
  const hidden = getHiddenSnapshot();
  const existing = new Set(state.queue.map((item) => item.id));
  const fresh = tracks.filter((track) => !hidden.includes(track.id) && !existing.has(track.id));

  if (fresh.length === 0) {
    return;
  }

  if (state.queue.length === 0) {
    const [first] = fresh;

    if (first) {
      void loadAndPlay(first, fresh, 0);
    }

    return;
  }

  emit({ ...state, queue: [...state.queue, ...fresh] });
}

/** The current track is what is playing: it leaves the queue by being skipped. */
/** Long-press reordering: move one queued track to another position. */
export function moveQueueItem(from: number, to: number): void {
  const queue = [...state.queue];

  if (from === to || from < 0 || to < 0 || from >= queue.length || to >= queue.length) {
    return;
  }

  const [moved] = queue.splice(from, 1);

  if (!moved) {
    return;
  }

  queue.splice(to, 0, moved);

  const index = state.track ? queue.findIndex((item) => item.id === state.track?.id) : -1;

  emit({ ...state, queue, index });
}

export function removeFromQueue(position: number): void {
  const target = state.queue[position];

  if (!target || target.id === state.track?.id) {
    return;
  }

  const queue = state.queue.filter((_, index) => index !== position);
  const index = state.track ? queue.findIndex((item) => item.id === state.track?.id) : -1;

  emit({ ...state, queue, index });
}

export function stopPlayback(): void {
  clearPreviewTimer();

  if (sleepTimer !== null) {
    window.clearTimeout(sleepTimer);
    sleepTimer = null;
  }

  playToken += 1;
  audio?.pause();

  if (audio) {
    audio.removeAttribute("src");
    audio.load();
  }

  emit({
    ...idlePlayerState,
    shuffle: state.shuffle,
    repeat: state.repeat,
    rate: state.rate,
    volume: state.volume,
  });
}
