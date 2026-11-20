import type { Track } from "@music/providers";

import { rememberRecentTrack } from "./recentTracks";

export type PlayerState = {
  /** The track loaded into the bar, playing or not. */
  track: Track | null;
  playingId: string | null;
  loadingId: string | null;
  error: string | null;
};

export const idlePlayerState: PlayerState = {
  track: null,
  playingId: null,
  loadingId: null,
  error: null,
};

let state: PlayerState = idlePlayerState;
let audio: HTMLAudioElement | null = null;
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

function element(): HTMLAudioElement {
  if (audio) {
    return audio;
  }

  audio = new Audio();
  audio.preload = "none";
  audio.addEventListener("ended", () => emit({ ...state, playingId: null }));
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

  audio.currentTime = Math.max(0, seconds);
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

/** One track at a time: starting another replaces whatever was playing. */
export async function toggleTrack(track: Track): Promise<void> {
  const player = element();

  if (state.track?.id === track.id) {
    if (state.playingId === track.id) {
      player.pause();
      emit({ ...state, playingId: null });
      return;
    }

    /* Paused: the source is still loaded, so resume instead of refetching. */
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

  player.pause();
  emit({ track, playingId: null, loadingId: track.id, error: null });

  try {
    const url = await resolveStreamUrl(track);

    if (!url) {
      throw new Error("This track has no playable stream.");
    }

    player.src = url;
    await player.play();

    emit({ track, playingId: track.id, loadingId: null, error: null });
    rememberRecentTrack(track);
  } catch (cause) {
    emit({
      track,
      playingId: null,
      loadingId: null,
      error: cause instanceof Error ? cause.message : "That track could not be played.",
    });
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

export function stopPlayback(): void {
  audio?.pause();

  if (audio) {
    audio.removeAttribute("src");
    audio.load();
  }

  emit(idlePlayerState);
}
