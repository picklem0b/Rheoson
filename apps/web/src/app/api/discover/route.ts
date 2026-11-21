import { activeProvider, type Track } from "@music/providers";
import { NextResponse } from "next/server";

/** One card in the reel feed: the track plus the reason it is here. */
type Reel = { track: Track; label: string };

/** Refresh must produce a different feed, so each retry starts further in. */
function rotate<T>(items: T[], offset: number): T[] {
  if (items.length === 0) {
    return items;
  }

  const start = offset % items.length;

  return [...items.slice(start), ...items.slice(0, start)];
}

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();

  return values.filter((value) => {
    const key = value.toLowerCase();

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

/**
 * The Discover feed: two catalogue views interleaved so consecutive cards do not
 * look like the same list, plus a small run from the artist this device played
 * last. Labels are computed here because the client only ever sees tracks.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const artists = uniqueStrings(
    params
      .getAll("artist")
      .map((name) => name.trim())
      .filter((name) => name.length > 0),
  ).slice(0, 2);
  const attempt = Number(params.get("retry") ?? "0");
  const shift = Number.isFinite(attempt) && attempt > 0 ? attempt * 3 : 0;
  const provider = activeProvider();

  try {
    const [rawWeek, rawMonth, ...personal] = await Promise.all([
      provider.trendingTracks({ limit: 14, period: "week" }),
      provider.trendingTracks({ limit: 14, period: "month" }),
      ...artists.map((name) =>
        provider.searchTracks(name, { limit: 4 }).catch(() => [] as Track[]),
      ),
    ]);

    const week = rotate(rawWeek, shift);
    const month = rotate(rawMonth, shift + 1);
    const reels: Reel[] = [];
    const seen = new Set<string>();

    function push(track: Track | undefined, label: string) {
      if (!track || seen.has(track.id)) {
        return;
      }

      seen.add(track.id);
      reels.push({ track, label });
    }

    /* Alternate the two charts so a swipe always changes the story. */
    for (let index = 0; index < Math.max(week.length, month.length); index += 1) {
      push(week[index], "Trending this week");
      push(month[index], "On repeat this month");
    }

    personal.flat().forEach((track, index) => {
      const artist = artists[index % Math.max(artists.length, 1)] ?? track.artist;
      push(track, `Because you played ${artist}`);
    });

    return NextResponse.json({ reels: reels.slice(0, 20) });
  } catch {
    return NextResponse.json(
      { error: "The catalogue did not answer. Give it a moment and try again." },
      { status: 502 },
    );
  }
}
