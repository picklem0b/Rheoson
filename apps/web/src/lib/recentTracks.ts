import type { Track } from "@music/providers";

import { rememberListeningDay } from "./listeningDays";
import { recordListeningPlay } from "./listeningStats";
import { readPreferences } from "./preferences";

const STORAGE_KEY = "rheoson-recents";
const LIMIT = 12;

function isTrack(value: unknown): value is Track {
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

let snapshot: Track[] | null = null;
const listeners = new Set<() => void>();

export function readRecentTracks(): Track[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isTrack).slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function getRecentSnapshot(): Track[] {
  if (!snapshot) {
    snapshot = readRecentTracks();
  }

  return snapshot;
}

export const emptyRecents: Track[] = [];

export function subscribeToRecents(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function write(next: Track[]): void {
  snapshot = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be unavailable; the in-memory snapshot still works.
    }
  }

  for (const listener of listeners) {
    listener();
  }
}

/** Playing a track is what makes it recent; repeats move it back to the front. */
export function rememberRecentTrack(track: Track): Track[] {
  const preferences = readPreferences();

  /* A paused activity feed records nothing at all. */
  if (preferences.pauseActivity) {
    return getRecentSnapshot();
  }

  /* History off means nothing about the play is written down: no recents, no
     listening day, no stats. It is the single switch for "remember what I
     played", so it has to reach all three stores. */
  if (!preferences.saveHistory) {
    return getRecentSnapshot();
  }

  /* One play is also one listening day, which is what the profile streak reads. */
  rememberListeningDay();
  recordListeningPlay(track);

  if (!preferences.keepRecentlyPlayed) {
    return getRecentSnapshot();
  }

  const next = [track, ...getRecentSnapshot().filter((item) => item.id !== track.id)].slice(
    0,
    LIMIT,
  );
  write(next);

  return next;
}

export function clearRecentTracks(): void {
  write([]);
}

/** Another tab changed the list: adopt it instead of serving stale state. */
export function syncRecentTracksFromStorage(event: StorageEvent): void {
  if (event.key !== STORAGE_KEY) {
    return;
  }

  snapshot = readRecentTracks();

  for (const listener of listeners) {
    listener();
  }
}
