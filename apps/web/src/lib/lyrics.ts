export type LyricsSource = "LRCLIB" | "NetEase" | "lyrics.ovh";

export type Lyrics = {
  plain: string | null;
  synced: string | null;
  instrumental: boolean;
  /** The service that answered, shown at the foot of the panel. */
  source?: LyricsSource;
};

export type LyricLine = { time: number; text: string };

const STAMP = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const CACHE_TTL = 24 * 60 * 60 * 1000;

type CacheEntry = { lyrics: Lyrics | null; at: number };

const cache = new Map<string, CacheEntry>();

function cacheKey(artist: string, title: string): string {
  return `${artist.trim().toLowerCase()}|${title.trim().toLowerCase()}`;
}

/** Turns an LRC block into timed lines; unsynced text stays as plain lyrics. */
export function parseSyncedLines(raw: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const line of raw.split("\n")) {
    const stamps = [...line.matchAll(STAMP)];

    if (stamps.length === 0) {
      continue;
    }

    const text = line.replace(STAMP, "").trim();

    for (const stamp of stamps) {
      const minutes = Number(stamp[1]);
      const seconds = Number(stamp[2]);
      const fraction = stamp[3] ? Number(`0.${stamp[3]}`) : 0;

      lines.push({ time: minutes * 60 + seconds + fraction, text });
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

export function readCachedLyrics(artist: string, title: string): Lyrics | null | undefined {
  const entry = cache.get(cacheKey(artist, title));

  if (!entry || Date.now() - entry.at > CACHE_TTL) {
    return undefined;
  }

  return entry.lyrics;
}

export async function fetchLyrics(
  artist: string,
  title: string,
  options: { signal?: AbortSignal; retry?: boolean } = {},
): Promise<Lyrics | null> {
  const key = cacheKey(artist, title);
  const cached = readCachedLyrics(artist, title);

  if (cached !== undefined && !options.retry) {
    return cached;
  }

  const query = new URLSearchParams({ artist, title });

  if (options.retry) {
    query.set("retry", String(Date.now()));
  }

  const response = await fetch(`/api/lyrics?${query.toString()}`, { signal: options.signal });

  if (!response.ok) {
    throw new Error("The lyrics service did not answer.");
  }

  const payload = (await response.json().catch(() => null)) as { lyrics?: Lyrics | null } | null;
  const lyrics = payload?.lyrics ?? null;

  cache.set(key, { lyrics, at: Date.now() });

  return lyrics;
}

/** The line being sung at `position`, or the one that just passed. */
export function activeLineIndex(lines: LyricLine[], position: number): number {
  let active = -1;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (!line || line.time > position + 0.25) {
      break;
    }

    active = index;
  }

  return active;
}
