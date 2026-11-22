import { activeProvider, getProviderOrNull } from "@music/providers";
import { NextResponse } from "next/server";

/** Resolves one track with a playable stream URL, which search results omit. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const providerParam = new URL(request.url).searchParams.get("provider") ?? "";
  /* Every track names its catalogue, so a Deezer or iTunes row resolves in its
     own adapter instead of being handed to Audius. */
  const provider = getProviderOrNull(providerParam) ?? activeProvider();

  try {
    const track = await provider.getTrack(id);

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
