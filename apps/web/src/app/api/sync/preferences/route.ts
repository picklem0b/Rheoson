import { NextResponse } from "next/server";

import { parsePreferences } from "@/lib/preferences";
import { loadPreferences, savePreferences } from "@/lib/sync/preferencesStore";
import { database, noStore, readJsonBody, syncUser } from "@/lib/sync/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** App settings follow the account so a second device opens the same way. */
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
    return NextResponse.json({ error: "Sign in to sync your settings." }, { status: 401 });
  }

  try {
    const stored = await loadPreferences(db, userId);

    return NextResponse.json(
      { preferences: stored ? parsePreferences(stored) : null },
      { headers: noStore },
    );
  } catch {
    return NextResponse.json({ error: "Settings could not be read." }, { status: 502 });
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
    return NextResponse.json({ error: "Sign in to save your settings." }, { status: 401 });
  }

  try {
    const body = (await readJsonBody(request)) as { preferences?: unknown };
    await savePreferences(db, userId, parsePreferences(body?.preferences));

    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Settings could not be saved." },
      { status: 400 },
    );
  }
}
