import { activeProvider, getProviderOrNull, type PublicPlaylist } from "@music/providers";
import { NextResponse } from "next/server";

/** Everything the artist screen needs, in one request. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const searchParams = new URL(request.url).searchParams;
  const provider = getProviderOrNull(searchParams.get("provider") ?? "") ?? activeProvider();
  const about = searchParams.get("about") === "1";
  /* The adapter may not offer artist playlists at all; a missing shelf is an
     empty shelf, not a failed page. */
  const playlistsFor = (limit: number): Promise<PublicPlaylist[]> =>
    provider.getArtistPlaylists
      ? provider.getArtistPlaylists(id, { limit }).catch(() => [])
      : Promise.resolve([]);

  try {
    if (about) {
      const [artist, tracks, albums] = await Promise.all([
        provider.getArtist(id),
        provider.getArtistTracks(id, { limit: 50 }).catch(() => []),
        provider.getArtistAlbums(id, { limit: 25 }).catch(() => []),
      ]);

      if (!artist) {
        return NextResponse.json(
          { error: "That artist is not in the catalogue." },
          { status: 404 },
        );
      }

      return NextResponse.json({
        artist,
        trackCount: tracks.length,
        albumCount: albums.length,
        topTrack: tracks[0] ?? null,
      });
    }

    const [artist, tracks, albums, playlists] = await Promise.all([
      provider.getArtist(id).catch(() => null),
      provider.getArtistTracks(id, { limit: 20 }).catch(() => []),
      provider.getArtistAlbums(id, { limit: 10 }).catch(() => []),
      playlistsFor(10),
    ]);

    if (!artist && tracks.length === 0) {
      return NextResponse.json({ error: "That artist is not in the catalogue." }, { status: 404 });
    }

    return NextResponse.json({
      artist: artist ?? {
        id,
        provider: provider.id,
        name: tracks[0]?.artist ?? "Unknown artist",
        handle: null,
        artworkUrl: tracks[0]?.artworkUrl ?? null,
        permalinkUrl: null,
      },
      tracks,
      albums,
      playlists,
    });
  } catch {
    return NextResponse.json(
      { error: "The catalogue did not answer. Give it a moment and try again." },
      { status: 502 },
    );
  }
}
