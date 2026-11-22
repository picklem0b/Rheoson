import {
  activeProvider,
  activeProviderId,
  listProviders,
  type ProviderId,
  type Track,
} from "@music/providers";
import { NextResponse } from "next/server";

import { trackKind } from "@/lib/trackKind";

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

/** A preview catalogue's chart entry is still a reel — it just plays 30s. */
function chartLabel(track: Track, provider: ProviderId): string {
  if (track.previewSeconds) {
    return `${track.previewSeconds}-second preview`;
  }

  return provider === activeProviderId ? "Trending this week" : "From other catalogues";
}

/**
 * The Discover feed: every catalogue's chart interleaved so consecutive cards
 * do not look like the same list, plus a small run from the artist this device
 * played last. Preview catalogues are kept in the feed rather than filtered
 * out: a 30-second card is a full card that stops when the preview does.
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

  /* Advanced settings narrow the feed; an empty list keeps every catalogue and
     every song shape. */
  const wantedProviders = params.getAll("provider").filter(Boolean) as ProviderId[];
  const wantedKinds = new Set(params.getAll("kind").filter(Boolean));

  const providers = listProviders().filter((provider) => {
    if (wantedProviders.length === 0) {
      return true;
    }

    return wantedProviders.includes(provider.id);
  });

  const home = activeProvider();
  const previews = providers.filter((provider) => provider.id !== activeProviderId);

  try {
    const [rawWeek, rawMonth, ...rawPreviews] = await Promise.all([
      home.trendingTracks({ limit: 14, period: "week" }).catch(() => [] as Track[]),
      home.trendingTracks({ limit: 14, period: "month" }).catch(() => [] as Track[]),
      ...previews.map((provider) =>
        provider.trendingTracks({ limit: 20 }).catch(() => [] as Track[]),
      ),
    ]);

    const personal = await Promise.all(
      artists.map((name) => home.searchTracks(name, { limit: 4 }).catch(() => [] as Track[])),
    );

    const week = rotate(rawWeek, shift);
    const month = rotate(rawMonth, shift + 1);
    const taken = rawPreviews.map((group, index) => rotate(group, shift + index + 2));

    const reels: Reel[] = [];
    const seen = new Set<string>();

    function push(track: Track | undefined, label: string) {
      if (!track || seen.has(track.id)) {
        return;
      }

      if (wantedKinds.size > 0 && !wantedKinds.has(trackKind(track).id)) {
        return;
      }

      seen.add(track.id);
      reels.push({ track, label });
    }

    /* Alternate the home charts with each preview catalogue, so a swipe always
       changes the story and the 30-second cards are not crowded out. */
    const longest = Math.max(week.length, month.length, ...taken.map((group) => group.length));

    for (let index = 0; index < longest; index += 1) {
      push(week[index], "Trending this week");
      push(month[index], "On repeat this month");

      for (let group = 0; group < previews.length; group += 1) {
        const provider = previews[group];
        const track = taken[group]?.[index];

        if (provider && track) {
          push(track, chartLabel(track, provider.id));
        }
      }
    }

    personal.flat().forEach((track, index) => {
      const artist = artists[index % Math.max(artists.length, 1)] ?? track.artist;
      push(track, `Because you played ${artist}`);
    });

    /* Preview cards are the point of the feed, so they are never cut by the
       cap: every 30-second card from every selected catalogue stays in, and the
       full-length picks fill whatever room is left. */
    const previewCount = reels.filter((reel) => Boolean(reel.track.previewSeconds)).length;
    const cap = Math.max(20, previewCount + 10);
    const keep = new Set<string>();

    for (const reel of reels) {
      if (reel.track.previewSeconds) {
        keep.add(`${reel.track.provider}:${reel.track.id}`);
      }
    }

    for (const reel of reels) {
      if (keep.size >= cap) {
        break;
      }

      keep.add(`${reel.track.provider}:${reel.track.id}`);
    }

    const feed = reels.filter((reel) => keep.has(`${reel.track.provider}:${reel.track.id}`));

    return NextResponse.json({ reels: feed });
  } catch {
    return NextResponse.json({ error: "Discover is unavailable right now." }, { status: 502 });
  }
}
