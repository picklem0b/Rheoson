import {
  type Album,
  type Artist,
  activeProvider,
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

/**
 * One query, four shelves. The results are independent, so a weak users index
 * must never take the track results down with it: each search settles alone and
 * a total failure is the only 502.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim() ?? "";
  const type = params.get("type") ?? "all";

  if (query.length < 2) {
    return NextResponse.json(emptyPayload);
  }

  const provider = activeProvider();
  const wants = (kind: keyof SearchPayload) => type === "all" || type === kind;

  const [tracks, artists, albums, playlists] = await Promise.allSettled([
    wants("tracks") ? provider.searchTracks(query, { limit: 20 }) : Promise.resolve([] as Track[]),
    wants("artists")
      ? provider.searchArtists(query, { limit: 8 })
      : Promise.resolve([] as Artist[]),
    wants("albums") ? provider.searchAlbums(query, { limit: 8 }) : Promise.resolve([] as Album[]),
    wants("playlists")
      ? provider.searchPlaylists(query, { limit: 8 })
      : Promise.resolve([] as PublicPlaylist[]),
  ]);

  const payload: SearchPayload = {
    tracks: tracks.status === "fulfilled" ? tracks.value : [],
    artists: artists.status === "fulfilled" ? artists.value : [],
    albums: albums.status === "fulfilled" ? albums.value : [],
    playlists: playlists.status === "fulfilled" ? playlists.value : [],
  };

  const everythingFailed =
    tracks.status === "rejected" &&
    artists.status === "rejected" &&
    albums.status === "rejected" &&
    playlists.status === "rejected";

  if (everythingFailed) {
    return NextResponse.json(
      { error: "The catalogue did not answer. Give it a moment and try again." },
      { status: 502 },
    );
  }

  return NextResponse.json(payload);
}
