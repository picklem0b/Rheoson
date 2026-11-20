import { activeProvider } from "@music/providers";
import { NextResponse } from "next/server";

/** Resolves one track with a playable stream URL, which search results omit. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const track = await activeProvider().getTrack(id);

    if (!track) {
      return NextResponse.json(
        { error: "That track is no longer in the catalogue." },
        { status: 404 },
      );
    }

    return NextResponse.json({ track });
  } catch {
    return NextResponse.json({ error: "The catalogue did not answer." }, { status: 502 });
  }
}
