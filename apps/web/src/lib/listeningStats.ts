import type { Track } from "@music/providers";

import { readPreferences } from "./preferences";

const STORAGE_KEY = "rheoson-listening-plays";
const LIMIT = 500;
const DAYS = 7;

export type ListeningPlay = {
  id: string;
  title: string;
  artist: string;
  artworkUrl: string | null;
  genre: string | null;
  seconds: number;
  at: number;
};

export type Ranking = { name: string; plays: number };

export type ListeningStats = {
  plays: number;
  minutes: number;
  artists: Ranking[];
  tracks: (Ranking & { id: string; artist: string; artworkUrl: string | null })[];
  genres: Ranking[];
  days: { date: string; label: string; plays: number }[];
  /** Minutes played today, for the profile's "today" line. */
  todayPlays: number;
};

function dayKey(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

function readPlays(): ListeningPlay[] {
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

    const cutoff = Date.now() - readPreferences().activityDays * 86_400_000;

    return parsed.filter((value): value is ListeningPlay => {
      if (!value || typeof value !== "object") {
        return false;
      }

      const play = value as Partial<ListeningPlay>;

      return (
        typeof play.id === "string" &&
        typeof play.title === "string" &&
        typeof play.artist === "string" &&
        typeof play.at === "number" &&
        play.at >= cutoff
      );
    });
  } catch {
    return [];
  }
}

function rank<T extends { plays: number }>(values: T[]): T[] {
  return values.sort((a, b) => b.plays - a.plays);
}

function compute(plays: ListeningPlay[], now: number): ListeningStats {
  const artists = new Map<string, number>();
  const tracks = new Map<
    string,
    { name: string; artist: string; artworkUrl: string | null; plays: number; id: string }
  >();
  const genres = new Map<string, number>();
  const byDay = new Map<string, number>();
  const seconds = plays.reduce((sum, play) => sum + (play.seconds || 0), 0);

  for (const play of plays) {
    artists.set(play.artist, (artists.get(play.artist) ?? 0) + 1);
    genres.set(play.genre ?? "Unlabelled", (genres.get(play.genre ?? "Unlabelled") ?? 0) + 1);

    const existing = tracks.get(play.id);
    tracks.set(play.id, {
      id: play.id,
      name: play.title,
      artist: play.artist,
      artworkUrl: play.artworkUrl,
      plays: (existing?.plays ?? 0) + 1,
    });

    const key = dayKey(new Date(play.at));
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }

  const days: ListeningStats["days"] = [];

  for (let offset = DAYS - 1; offset >= 0; offset -= 1) {
    const date = new Date(now);
    date.setDate(date.getDate() - offset);
    const key = dayKey(date);

    days.push({
      date: key,
      label: new Intl.DateTimeFormat(undefined, { weekday: "narrow" }).format(date),
      plays: byDay.get(key) ?? 0,
    });
  }

  return {
    plays: plays.length,
    minutes: Math.round(seconds / 60),
    artists: rank([...artists].map(([name, count]) => ({ name, plays: count }))).slice(0, 5),
    tracks: rank([...tracks.values()].map((track) => ({ ...track, plays: track.plays })))
      .slice(0, 5)
      .map((track) => ({
        id: track.id,
        name: track.name,
        plays: track.plays,
        artist: track.artist,
        artworkUrl: track.artworkUrl,
      })),
    genres: rank([...genres].map(([name, count]) => ({ name, plays: count }))).slice(0, 4),
    days,
    todayPlays: byDay.get(dayKey(new Date(now))) ?? 0,
  };
}

let plays: ListeningPlay[] | null = null;
let snapshot: ListeningStats | null = null;
const listeners = new Set<() => void>();

function getPlays(): ListeningPlay[] {
  if (!plays) {
    plays = readPlays();
  }

  return plays;
}

export const emptyListeningStats: ListeningStats = {
  plays: 0,
  minutes: 0,
  artists: [],
  tracks: [],
  genres: [],
  days: [],
  todayPlays: 0,
};

export function getListeningStatsSnapshot(): ListeningStats {
  if (!snapshot) {
    snapshot = compute(getPlays(), Date.now());
  }

  return snapshot;
}

export function subscribeToListeningStats(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Every play is one row: what was played, from which genre, and for how long. */
export function recordListeningPlay(track: Track): void {
  if (typeof window === "undefined" || readPreferences().pauseActivity) {
    return;
  }

  const play: ListeningPlay = {
    id: track.id,
    title: track.title,
    artist: track.artist,
    artworkUrl: track.artworkUrl,
    genre: track.genre ?? null,
    seconds: track.durationSeconds,
    at: Date.now(),
  };

  const next = [play, ...getPlays()].slice(0, LIMIT);

  plays = next;
  snapshot = null;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The in-memory list still counts for this session.
  }

  for (const listener of listeners) {
    listener();
  }
}

export function clearListeningStats(): void {
  plays = [];
  snapshot = null;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to clear.
    }
  }

  for (const listener of listeners) {
    listener();
  }
}
