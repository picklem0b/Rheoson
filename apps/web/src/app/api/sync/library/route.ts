import { NextResponse } from "next/server";

import { parseLibrary } from "@/lib/library";
import { loadLibrary, saveLibrary } from "@/lib/sync/libraryStore";
import { database, noStore, readJsonBody, syncUser } from "@/lib/sync/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The account's saved songs and playlists. */
export async function GET() {
  const db = database();

  if (!db) {
    return NextResponse.json(
      { error: "Sync is not configured on this deployment." },
      { status: 503 },
    );
  }

  const userId = await syncUser();

  if (!userId) {
    return NextResponse.json({ error: "Sign in to sync your library." }, { status: 401 });
  }

  try {
    return NextResponse.json({ library: await loadLibrary(db, userId) }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "The library could not be read." }, { status: 502 });
  }
}

/** Replaces the account's library with this device's merged copy. */
export async function PUT(request: Request) {
  const db = database();

  if (!db) {
    return NextResponse.json(
      { error: "Sync is not configured on this deployment." },
      { status: 503 },
    );
  }

  const userId = await syncUser();

  if (!userId) {
    return NextResponse.json({ error: "Sign in to save your library." }, { status: 401 });
  }

  try {
    const body = (await readJsonBody(request)) as { library?: unknown };
    const library = parseLibrary(body?.library);

    await saveLibrary(db, userId, library);

    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "The library could not be saved." },
      { status: 400 },
    );
  }
}
