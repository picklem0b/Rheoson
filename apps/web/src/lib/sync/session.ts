import { auth } from "@clerk/nextjs/server";
import { createDb, type Database } from "@music/db";

/**
 * Server-only helpers for the sync routes.
 *
 * Both halves fail closed: without DATABASE_URL there is nowhere to write, and
 * without Clerk there is no account to write for. A guest reaching these
 * routes gets a JSON error, never a half-applied write.
 */
export function database(): Database | null {
  const url = process.env.DATABASE_URL;

  if (!url) {
    return null;
  }

  try {
    return createDb(url);
  } catch {
    return null;
  }
}

export async function syncUser(): Promise<string | null> {
  if (!process.env.CLERK_SECRET_KEY) {
    return null;
  }

  try {
    const { userId } = await auth();

    return userId ?? null;
  } catch {
    /* No middleware context, or Clerk is misconfigured: treat as a guest. */
    return null;
  }
}

export const noStore = { "cache-control": "no-store" } as const;

/** Bodies are bounded so one request cannot fill the database. */
export const MAX_SYNC_BYTES = 512_000;

export async function readJsonBody(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? 0);

  if (Number.isFinite(length) && length > MAX_SYNC_BYTES) {
    throw new Error("That payload is too large to sync.");
  }

  const text = await request.text();

  if (text.length > MAX_SYNC_BYTES) {
    throw new Error("That payload is too large to sync.");
  }

  return JSON.parse(text) as unknown;
}
