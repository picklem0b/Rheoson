import { activeProvider, getProviderOrNull } from "@music/providers";
import { NextResponse } from "next/server";

/** The tracks inside a public catalogue playlist, in the curator's order. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const providerParam = new URL(request.url).searchParams.get("provider") ?? "";
  const provider = getProviderOrNull(providerParam) ?? activeProvider();

  try {
    const tracks = await provider.getPlaylistTracks(id);

    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json({ error: "That playlist could not be opened." }, { status: 502 });
  }
}
