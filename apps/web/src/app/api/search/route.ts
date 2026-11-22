import {
  type Album,
  type Artist,
  activeProvider,
  activeProviderId,
  listProviders,
  type PublicPlaylist,
  type Track,
} from "@music/providers";
import { NextResponse } from "next/server";

type SearchPayload = {
  tracks: Track[];
  artists: Artist[];
  albums: Album[];
  playlists: PublicPlaylist[];
};

const emptyPayload: SearchPayload = { tracks: [], artists: [], albums: [], playlists: [] };

/** Case, punctuation and spacing should not make the same song appear twice. */
function key(...parts: (string | null | undefined)[]): string {
  return parts
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Round-robin merge: the active catalogue leads, the preview catalogues fill
 * the gaps, and an identical song is only kept once — the first copy, which is
 * the one that can play in full.
 */
function merge<T>(groups: T[][], limit: number, identify: (item: T) => string): T[] {
  const seen = new Set<string>();
  const merged: T[] = [];
  const longest = groups.reduce((max, group) => Math.max(max, group.length), 0);

  for (let index = 0; index < longest && merged.length < limit; index += 1) {
    for (const group of groups) {
      const item = group[index];

      if (!item) {
        continue;
      }

      const id = identify(item);

      if (seen.has(id)) {
        continue;
      }

      seen.add(id);
      merged.push(item);

      if (merged.length >= limit) {
        break;
      }
    }
  }

  return merged;
}

/** A term in the artist line counts for more than one in the title. */
function relevance(track: Track, terms: string[], query: string): number {
  const title = track.title.toLowerCase();
  const artist = track.artist.toLowerCase();
  let score = title === query ? 6 : 0;

  for (const term of terms) {
    if (artist.includes(term)) {
      score += 3;
    } else if (title.includes(term)) {
      score += 2;
    }
  }

  return score;
}

/** The best answers first, whoever supplied them; provider order breaks ties. */
function byRelevance(tracks: Track[], query: string): Track[] {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 1);
  const wanted = query.trim().toLowerCase();

  if (terms.length === 0) {
    return tracks;
  }

  return tracks
    .map((track, index) => ({ track, index, score: relevance(track, terms, wanted) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.track);
}

async function settle<T>(work: Promise<T[]>): Promise<T[]> {
  return work.then((rows) => rows).catch(() => []);
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim() ?? "";
  const type = params.get("type") ?? "all";

  if (query.length < 2) {
    return NextResponse.json(emptyPayload);
  }

  const home = activeProvider();
  /* Advanced settings narrow the catalogues; the home catalogue leads whenever
     it is one of them. */
  const picked = new Set(
    (params.get("providers") ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  );
  const candidates = [home, ...listProviders().filter((item) => item.id !== activeProviderId)];
  const providers =
    picked.size === 0 ? candidates : candidates.filter((provider) => picked.has(provider.id));
  const wants = (kind: keyof SearchPayload) => type === "all" || type === kind;

  try {
    const [trackGroups, artistGroups, albumGroups, playlistGroups] = await Promise.all([
      wants("tracks")
        ? Promise.all(
            providers.map((provider) => settle(provider.searchTracks(query, { limit: 12 }))),
          )
        : Promise.resolve([] as Track[][]),
      wants("artists")
        ? Promise.all(
            providers.map((provider) => settle(provider.searchArtists(query, { limit: 5 }))),
          )
        : Promise.resolve([] as Artist[][]),
      wants("albums")
        ? Promise.all(
            providers.map((provider) => settle(provider.searchAlbums(query, { limit: 5 }))),
          )
        : Promise.resolve([] as Album[][]),
      wants("playlists")
        ? Promise.all(
            providers.map((provider) => settle(provider.searchPlaylists(query, { limit: 5 }))),
          )
        : Promise.resolve([] as PublicPlaylist[][]),
    ]);

    return NextResponse.json({
      tracks: byRelevance(
        merge(trackGroups, 24, (track) => key(track.title, track.artist)),
        query,
      ),
      artists: merge(artistGroups, 10, (artist) => key(artist.name)),
      albums: merge(albumGroups, 10, (album) => key(album.title, album.artist)),
      playlists: merge(playlistGroups, 10, (playlist) => key(playlist.title, playlist.artist)),
    } satisfies SearchPayload);
  } catch {
    return NextResponse.json({ error: "Search is unavailable right now." }, { status: 502 });
  }
}
