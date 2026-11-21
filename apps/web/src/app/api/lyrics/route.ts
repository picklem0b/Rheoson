import { NextResponse } from "next/server";

/**
 * Lyrics come from LRCLIB, a free, key-less lyrics database. The browser must
 * not call it directly: it needs a User-Agent the app owns, and the response is
 * cached here so repeats of the same track cost nothing.
 */
const LRCLIB = "https://lrclib.net/api";
const HEADERS = {
  accept: "application/json",
  "user-agent": "Rheoson/0.1 (https://rheoson.app)",
};

type LrclibTrack = {
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
  instrumental?: boolean;
};

type LyricsPayload = {
  plain: string | null;
  synced: string | null;
  instrumental: boolean;
};

/* A retry has to reach LRCLIB again, so it skips the data cache this route
   otherwise relies on. */
async function fetchJson(url: string, bypassCache: boolean): Promise<LrclibTrack | null> {
  const response = await fetch(
    url,
    bypassCache
      ? { headers: HEADERS, signal: AbortSignal.timeout(6000), cache: "no-store" }
      : { headers: HEADERS, signal: AbortSignal.timeout(6000), next: { revalidate: 86_400 } },
  );

  if (!response.ok) {
    return null;
  }

  return (await response.json().catch(() => null)) as LrclibTrack | null;
}

function toPayload(raw: LrclibTrack | null): LyricsPayload | null {
  if (!raw) {
    return null;
  }

  const plain = raw.plainLyrics?.trim() ? raw.plainLyrics : null;
  const synced = raw.syncedLyrics?.trim() ? raw.syncedLyrics : null;

  if (!plain && !synced) {
    return raw.instrumental ? { plain: null, synced: null, instrumental: true } : null;
  }

  return { plain, synced, instrumental: Boolean(raw.instrumental) };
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

  const query = new URLSearchParams({ artist_name: artist, track_name: title });

  try {
    const exact = await fetchJson(`${LRCLIB}/get?${query.toString()}`, retry);
    const payload = toPayload(exact);

    if (payload) {
      return NextResponse.json({ lyrics: payload });
    }

    /* The exact lookup is strict about titles, so fall back to a search and
       keep the first result that actually carries lyrics. */
    const response = await fetch(
      `${LRCLIB}/search?${query.toString()}`,
      retry
        ? { headers: HEADERS, signal: AbortSignal.timeout(6000), cache: "no-store" }
        : { headers: HEADERS, signal: AbortSignal.timeout(6000), next: { revalidate: 86_400 } },
    );
    const rows = response.ok ? ((await response.json().catch(() => [])) as LrclibTrack[]) : [];

    for (const row of Array.isArray(rows) ? rows : []) {
      const found = toPayload(row);

      if (found && (found.plain || found.synced)) {
        return NextResponse.json({ lyrics: found });
      }
    }

    return NextResponse.json({ lyrics: null });
  } catch {
    return NextResponse.json(
      { lyrics: null, error: "The lyrics service did not answer." },
      { status: 502 },
    );
  }
}
