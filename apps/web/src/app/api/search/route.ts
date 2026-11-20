import { activeProvider } from "@music/providers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (query.length < 2) {
    return NextResponse.json({ tracks: [] });
  }

  try {
    const tracks = await activeProvider().searchTracks(query, { limit: 20 });

    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json(
      { error: "The catalogue did not answer. Give it a moment and try again." },
      { status: 502 },
    );
  }
}
