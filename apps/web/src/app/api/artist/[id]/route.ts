import { activeProvider } from "@music/providers";
import { NextResponse } from "next/server";

/** Everything the artist screen needs, in one request. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const provider = activeProvider();

  try {
    const [artist, tracks, albums] = await Promise.all([
      provider.getArtist(id).catch(() => null),
      provider.getArtistTracks(id, { limit: 20 }).catch(() => []),
      provider.getArtistAlbums(id, { limit: 10 }).catch(() => []),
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
        permalinkUrl: tracks[0]?.permalinkUrl ?? null,
      },
      tracks,
      albums,
    });
  } catch {
    return NextResponse.json(
      { error: "The catalogue did not answer. Give it a moment and try again." },
      { status: 502 },
    );
  }
}
