import { NextResponse } from "next/server";

import { parseFollows } from "@/lib/follows";
import { loadFollows, saveFollows } from "@/lib/sync/followStore";
import { database, noStore, readJsonBody, syncUser } from "@/lib/sync/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Artists followed by the signed-in listener. */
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
    return NextResponse.json({ error: "Sign in to sync who you follow." }, { status: 401 });
  }

  try {
    return NextResponse.json({ follows: await loadFollows(db, userId) }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Follows could not be read." }, { status: 502 });
  }
}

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
    return NextResponse.json({ error: "Sign in to follow artists." }, { status: 401 });
  }

  try {
    const body = (await readJsonBody(request)) as { follows?: unknown };
    await saveFollows(db, userId, parseFollows(body?.follows));

    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Follows could not be saved." },
      { status: 400 },
    );
  }
}
