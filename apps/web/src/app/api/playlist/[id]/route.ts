import { activeProvider } from "@music/providers";
import { NextResponse } from "next/server";

/** The tracks inside a public catalogue playlist, in the curator's order. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;

  try {
    const tracks = await activeProvider().getPlaylistTracks(id);

    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json({ error: "That playlist could not be opened." }, { status: 502 });
  }
}
