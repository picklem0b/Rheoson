import { type Album, activeProvider, type Track } from "@music/providers";
import { NextResponse } from "next/server";

function unique(tracks: Track[]): Track[] {
  const seen = new Set<string>();

  return tracks.filter((track) => {
    if (seen.has(track.id)) {
      return false;
    }

    seen.add(track.id);

    return true;
  });
}

/**
 * One request for the whole Home tab: what the catalogue is trending, a row
 * built from the artists this device has actually played, and the albums of the
 * most recently played artist that has any.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const artists = params
    .getAll("artist")
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .slice(0, 3);
  const artistIds = [
    ...new Set(
      params
        .getAll("artistId")
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    ),
  ].slice(0, 3);
  const provider = activeProvider();

  try {
    const [trending, ...artistResults] = await Promise.all([
      provider.trendingTracks({ limit: 12, period: "week" }),
      ...artists.map((name) =>
        provider.searchTracks(name, { limit: 5 }).catch(() => [] as Track[]),
      ),
    ]);

    const fromHistory = unique(artistResults.flat())
      .filter((track) => !trending.some((item) => item.id === track.id))
      .slice(0, 12);

    /* No history yet, or every result was already trending: fall back to the
       catalogue's own month view, which is a genuinely different list. */
    const recommended =
      fromHistory.length > 0
        ? fromHistory
        : await provider.trendingTracks({ limit: 12, period: "month" });

    /* Recent artists often have no albums at all, so walk them newest first and
       show the first artist who does instead of leaving the row empty. A first
       visit has no history, so it starts from whoever is trending. */
    let albums: Album[] = [];
    const candidates =
      artistIds.length > 0
        ? artistIds
        : [trending[0]?.artistId].filter((id): id is string => Boolean(id));

    for (const id of candidates) {
      const found = await provider.getArtistAlbums(id, { limit: 10 }).catch(() => [] as Album[]);

      if (found.length > 0) {
        albums = found;
        break;
      }
    }

    return NextResponse.json({
      trending,
      recommended,
      albums,
      albumArtist: albums[0]?.artist ?? "",
    });
  } catch {
    return NextResponse.json(
      { error: "The catalogue did not answer. Give it a moment and try again." },
      { status: 502 },
    );
  }
}
