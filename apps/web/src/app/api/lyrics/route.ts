import { NextResponse } from "next/server";

import { cleanArtistName, cleanTitle } from "@/lib/trackTitle";

/**
 * Lyrics come from every key-less service that still answers, best first:
 * LRCLIB (plain and time-synced, crowdsourced), NetEase Cloud Music (plain and
 * time-synced, very wide catalogue) and lyrics.ovh (plain, mostly Western pop).
 *
 * Everything else needs a key, a paid tier or is gone: Genius only exposes
 * metadata without an OAuth token, Musixmatch has no free tier, ChartLyrics has
 * been offline since 2025, and Lyrist rate-limits shared hosts into a 429. The
 * browser never calls these services directly — LRCLIB wants a User-Agent the
 * app owns — and answers are cached here so a repeat costs nothing.
 */
const LRCLIB = "https://lrclib.net/api";
const NETEASE = "https://music.163.com/api";
const OVH = "https://api.lyrics.ovh/v1";

const HEADERS = {
  accept: "application/json",
  "user-agent": "Rheoson/0.1 (https://rheoson.app)",
};

const NETEASE_HEADERS = {
  accept: "application/json",
  "user-agent": "Mozilla/5.0 (compatible; Rheoson/0.1)",
  referer: "https://music.163.com",
  origin: "https://music.163.com",
};

type LrclibTrack = {
  artistName?: string;
  trackName?: string;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
  instrumental?: boolean;
};

type NeteaseSong = { id?: number; name?: string; artists?: { name?: string }[] };
type NeteaseSearch = { result?: { songs?: NeteaseSong[] } };
type NeteaseLyric = { lrc?: { lyric?: string }; tlyric?: { lyric?: string } };

export type LyricsSource = "LRCLIB" | "NetEase" | "lyrics.ovh";

export type LyricsPayload = {
  plain: string | null;
  synced: string | null;
  instrumental: boolean;
  /** Which service answered, so the panel can credit it. */
  source: LyricsSource;
};

const STAMP = /\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g;

/** The words that identify a song, without guests, versions or punctuation. */
function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .replace(/\b(?:ft|feat|featuring|remaster(?:ed)?|version|official|video|audio|lyrics?)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((token) => token.length > 1);
}

/**
 * How much of what we asked for is actually in the row. LRCLIB's search matches
 * loosely — an upload title will happily return a different song with the same
 * word in it — so a result is only used when the title and the artist both line
 * up. Wrong lyrics are worse than no lyrics.
 */
function covers(wanted: string, candidate: string): number {
  const wantedTokens = new Set(tokens(wanted));
  const candidateTokens = new Set(tokens(candidate));

  if (wantedTokens.size === 0) {
    return 0;
  }

  let found = 0;

  for (const token of wantedTokens) {
    if (candidateTokens.has(token)) {
      found += 1;
    }
  }

  return found / wantedTokens.size;
}

function matchesSong(row: LrclibTrack, artist: string, title: string): boolean {
  const rowTitle = row.trackName ?? "";
  const rowArtist = row.artistName ?? "";

  return covers(title, rowTitle) >= 0.6 && covers(artist, rowArtist) >= 0.5;
}

function cacheOption(bypassCache: boolean) {
  return bypassCache ? { cache: "no-store" as const } : { next: { revalidate: 86_400 } };
}

async function fetchWithTimeout(
  url: string,
  bypassCache: boolean,
  headers: Record<string, string> = HEADERS,
) {
  return fetch(url, {
    headers,
    signal: AbortSignal.timeout(6000),
    ...cacheOption(bypassCache),
  });
}

function toLrclibPayload(raw: LrclibTrack | null): LyricsPayload | null {
  if (!raw) {
    return null;
  }

  const plain = raw.plainLyrics?.trim() ? raw.plainLyrics : null;
  const synced = raw.syncedLyrics?.trim() ? raw.syncedLyrics : null;

  if (!plain && !synced) {
    return raw.instrumental
      ? { plain: null, synced: null, instrumental: true, source: "LRCLIB" }
      : null;
  }

  return { plain, synced, instrumental: Boolean(raw.instrumental), source: "LRCLIB" };
}

/** Exact match first; the search endpoint is strict about titles and albums. */
async function fromLrclib(
  artist: string,
  title: string,
  bypassCache: boolean,
): Promise<LyricsPayload | null> {
  const query = new URLSearchParams({ artist_name: artist, track_name: title });

  const exact = await fetchWithTimeout(`${LRCLIB}/get?${query}`, bypassCache)
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);

  const exactPayload = toLrclibPayload(exact as LrclibTrack | null);

  if (exactPayload) {
    return exactPayload;
  }

  const rows = await fetchWithTimeout(`${LRCLIB}/search?${query}`, bypassCache)
    .then((response) => (response.ok ? response.json() : []))
    .catch(() => []);

  for (const row of Array.isArray(rows) ? (rows as LrclibTrack[]) : []) {
    const found = toLrclibPayload(row);

    if (found && (found.plain || found.synced) && matchesSong(row, artist, title)) {
      return found;
    }
  }

  return null;
}

/**
 * NetEase answers in LRC and covers a much wider catalogue than any Western
 * free service. The search picks the closest of the first few hits, and the
 * translated line is appended when one exists so non-native listeners get both.
 */
async function fromNetease(
  artist: string,
  title: string,
  bypassCache: boolean,
): Promise<LyricsPayload | null> {
  const searchUrl = `${NETEASE}/search/get?s=${encodeURIComponent(
    `${title} ${artist}`,
  )}&type=1&limit=5`;

  const found = await fetchWithTimeout(searchUrl, bypassCache, NETEASE_HEADERS)
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);

  const songs = Array.isArray((found as NeteaseSearch | null)?.result?.songs)
    ? ((found as NeteaseSearch).result?.songs ?? [])
    : [];

  for (const song of songs.slice(0, 4)) {
    if (typeof song.id !== "number") {
      continue;
    }

    const songArtist = (song.artists ?? []).map((entry) => entry.name ?? "").join(" ");

    /* NetEase's search is even looser than LRCLIB's: name and artist must back
       the answer before its lyrics are shown. */
    if (covers(title, song.name ?? "") < 0.6 || covers(artist, songArtist) < 0.4) {
      continue;
    }

    const body = await fetchWithTimeout(
      `${NETEASE}/song/lyric?id=${song.id}&lv=1&kv=1&tv=-1`,
      bypassCache,
      NETEASE_HEADERS,
    )
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);

    const raw = (body as NeteaseLyric | null)?.lrc?.lyric ?? "";
    const translated = (body as NeteaseLyric | null)?.tlyric?.lyric ?? "";

    if (!raw.trim()) {
      continue;
    }

    const synced = /\[\d{1,2}:\d{2}/.test(raw) ? raw : null;
    const plain =
      raw
        .replace(STAMP, "")
        .replace(/^\[[a-z]+:.*\]$/gim, "")
        .trim() || null;
    const translation = translated.replace(STAMP, "").trim();

    if (!plain && !synced) {
      continue;
    }

    return {
      plain: translation ? `${plain}\n\n${translation}` : plain,
      synced,
      instrumental: /纯音乐|純音樂|instrumental/i.test(raw),
      source: "NetEase",
    };
  }

  return null;
}

/** lyrics.ovh returns a single plain-text body, sometimes with a printed header. */
async function fromLyricsOvh(
  artist: string,
  title: string,
  bypassCache: boolean,
): Promise<LyricsPayload | null> {
  const url = `${OVH}/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`;
  const body = await fetchWithTimeout(url, bypassCache)
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);

  const raw = typeof body?.lyrics === "string" ? body.lyrics : "";
  const plain = raw
    .replace(/\r/g, "")
    .replace(/^Paroles de la chanson .* par .*$/gim, "")
    .trim();

  if (!plain) {
    return null;
  }

  return { plain, synced: null, instrumental: false, source: "lyrics.ovh" };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const rawArtist = params.get("artist")?.trim() ?? "";
  const rawTitle = params.get("title")?.trim() ?? "";
  /* Upload titles arrive from older clients and from catalogue metadata; read
     the song out of them before asking anyone for lyrics. */
  const artist = cleanArtistName(rawArtist);
  const title = cleanTitle(rawTitle, rawArtist);
  /* The panel's Try again button sends this, and it must not read a stale miss. */
  const retry = params.has("retry");

  if (!artist || !title) {
    return NextResponse.json({ error: "Missing track title or artist." }, { status: 400 });
  }

  try {
    /* Each provider is tried in turn; a timed-out or empty service hands over
       to the next one instead of failing the panel. */
    const providers = [
      () => fromLrclib(artist, title, retry),
      () => fromNetease(artist, title, retry),
      () => fromLyricsOvh(artist, title, retry),
    ];

    for (const provider of providers) {
      const found = await provider().catch(() => null);

      if (found && (found.plain || found.synced || found.instrumental)) {
        return NextResponse.json({ lyrics: found });
      }
    }

    return NextResponse.json({ lyrics: null });
  } catch {
    return NextResponse.json(
      { lyrics: null, error: "Lyrics are unavailable right now." },
      { status: 502 },
    );
  }
}
