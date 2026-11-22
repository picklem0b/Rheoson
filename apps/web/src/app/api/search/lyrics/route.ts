import { NextResponse } from "next/server";

import { cleanArtistName, cleanTitle } from "@/lib/trackTitle";

/**
 * Search a line of lyrics, not a title.
 *
 * LRCLIB is the one key-less service that answers a free-text query with the
 * lyrics attached, so the query goes there, candidates are read, and only rows
 * whose own words contain what was typed survive. The snippet is the matching
 * line, which is what the suggestion list shows under "Lyrics:".
 */
const LRCLIB = "https://lrclib.net/api";
const HEADERS = {
  accept: "application/json",
  "user-agent": "Rheoson/0.1 (https://rheoson.app)",
};

type LrclibRow = {
  trackName?: string;
  artistName?: string;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
};

export type LyricMatch = {
  title: string;
  artist: string;
  /** The line that contains the query. */
  snippet: string;
};

const STAMP = /\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g;

function words(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((word) => word.length > 2);
}

function cleanLine(line: string): string {
  return line
    .replace(STAMP, "")
    .replace(/^\[[a-z]+:.*\]$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (query.length < 4) {
    return NextResponse.json({ matches: [] satisfies LyricMatch[] });
  }

  const wanted = words(query);

  try {
    const url = `${LRCLIB}/search?q=${encodeURIComponent(query)}`;
    const rows = await fetch(url, {
      headers: HEADERS,
      signal: AbortSignal.timeout(6000),
      next: { revalidate: 86_400 },
    })
      .then((response) => (response.ok ? response.json() : []))
      .catch(() => []);

    const matches: LyricMatch[] = [];
    const seen = new Set<string>();

    for (const row of Array.isArray(rows) ? (rows as LrclibRow[]) : []) {
      const text = `${row.plainLyrics ?? ""}\n${row.syncedLyrics ?? ""}`;

      if (!text.trim() || !row.trackName) {
        continue;
      }

      const title = cleanTitle(row.trackName, row.artistName ?? "");
      const artist = cleanArtistName(row.artistName ?? "");
      const key = `${title}|${artist}`.toLowerCase();

      if (seen.has(key)) {
        continue;
      }

      const line = text
        .split("\n")
        .map(cleanLine)
        .find((candidate) => {
          const lower = candidate.toLowerCase();
          const covered = wanted.filter((word) => lower.includes(word)).length;

          return wanted.length > 0 && covered / wanted.length >= 0.6;
        });

      if (!line) {
        continue;
      }

      seen.add(key);
      matches.push({ title, artist, snippet: line.slice(0, 120) });

      if (matches.length >= 6) {
        break;
      }
    }

    return NextResponse.json({ matches });
  } catch {
    return NextResponse.json({ matches: [] satisfies LyricMatch[] });
  }
}
