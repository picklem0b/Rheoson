import type { Artist } from "@music/providers";

const STORAGE_KEY = "rheoson-follows";

let snapshot: Artist[] | null = null;
const listeners = new Set<() => void>();

function isArtist(value: unknown): value is Artist {
  if (!value || typeof value !== "object") {
    return false;
  }

  const artist = value as Partial<Artist>;

  return typeof artist.id === "string" && typeof artist.name === "string";
}

function readFollows(): Artist[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    return Array.isArray(parsed) ? parsed.filter(isArtist) : [];
  } catch {
    return [];
  }
}

export const emptyFollows: Artist[] = [];

export function getFollowSnapshot(): Artist[] {
  if (!snapshot) {
    snapshot = readFollows();
  }

  return snapshot;
}

export function subscribeToFollows(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function write(next: Artist[]): Artist[] {
  snapshot = next;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The in-memory list still follows this session.
    }
  }

  for (const listener of listeners) {
    listener();
  }

  return next;
}

export function toggleFollowedArtist(artist: Artist): Artist[] {
  const current = getFollowSnapshot();
  const followed = current.some((item) => item.id === artist.id);

  return write(followed ? current.filter((item) => item.id !== artist.id) : [artist, ...current]);
}
