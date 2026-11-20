import type { Track } from "@music/providers";

import { rememberRecentTrack } from "./recentTracks";

export type PlayerState = {
  playingId: string | null;
  loadingId: string | null;
  error: string | null;
};

export const idlePlayerState: PlayerState = { playingId: null, loadingId: null, error: null };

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
    emit({ playingId: null, loadingId: null, error: "That stream could not be played." }),
  );

  return audio;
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

  if (state.playingId === track.id) {
    player.pause();
    emit({ ...state, playingId: null });
    return;
  }

  player.pause();
  emit({ playingId: null, loadingId: track.id, error: null });

  try {
    const url = await resolveStreamUrl(track);

    if (!url) {
      throw new Error("This track has no playable stream.");
    }

    player.src = url;
    await player.play();

    emit({ playingId: track.id, loadingId: null, error: null });
    rememberRecentTrack(track);
  } catch (cause) {
    emit({
      playingId: null,
      loadingId: null,
      error: cause instanceof Error ? cause.message : "That track could not be played.",
    });
  }
}

export function stopPlayback(): void {
  audio?.pause();
  emit({ ...idlePlayerState, error: state.error });
}
