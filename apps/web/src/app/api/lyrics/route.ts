import { NextResponse } from "next/server";

/**
 * Lyrics come from the two key-less lyric services that still answer, best
 * first: LRCLIB (plain and time-synced, crowdsourced) then lyrics.ovh (plain).
 * Genius and Musixmatch are neither free nor key-less, and ChartLyrics has been
 * offline since 2025. The browser must not call either service directly —
 * LRCLIB wants a User-Agent the app owns — and the answer is cached here so a
 * repeat of the same track costs nothing.
 */
const LRCLIB = "https://lrclib.net/api";
const OVH = "https://api.lyrics.ovh/v1";

const HEADERS = {
  accept: "application/json",
  "user-agent": "Rheoson/0.1 (https://rheoson.app)",
};

type LrclibTrack = {
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
  instrumental?: boolean;
};

export type LyricsPayload = {
  plain: string | null;
  synced: string | null;
  instrumental: boolean;
  /** Which service answered, so the panel can credit it. */
  source: "LRCLIB" | "lyrics.ovh";
};

function cacheOption(bypassCache: boolean) {
  return bypassCache ? { cache: "no-store" as const } : { next: { revalidate: 86_400 } };
}

async function fetchWithTimeout(url: string, bypassCache: boolean, headers = HEADERS) {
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

    if (found && (found.plain || found.synced)) {
      return found;
    }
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
  const artist = params.get("artist")?.trim() ?? "";
  const title = params.get("title")?.trim() ?? "";
  /* The panel's Try again button sends this, and it must not read a stale miss. */
  const retry = params.has("retry");

  if (!artist || !title) {
    return NextResponse.json({ error: "A track title and artist are required." }, { status: 400 });
  }

  try {
    /* Each provider is tried in turn; a timed-out or empty service hands over
       to the next one instead of failing the panel. */
    const providers = [
      () => fromLrclib(artist, title, retry),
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
      { lyrics: null, error: "The lyrics services did not answer." },
      { status: 502 },
    );
  }
}
