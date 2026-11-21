import type { Database } from "@music/db";
import { follows, users } from "@music/db";
import type { Artist } from "@music/providers";
import { asc, eq } from "drizzle-orm";

export async function loadFollows(db: Database, userId: string): Promise<Artist[]> {
  const rows = await db
    .select()
    .from(follows)
    .where(eq(follows.userId, userId))
    .orderBy(asc(follows.createdAt));

  return rows.map((row) => row.artist as Artist);
}

export async function saveFollows(db: Database, userId: string, artists: Artist[]): Promise<void> {
  await db.insert(users).values({ id: userId }).onConflictDoNothing();
  await db.delete(follows).where(eq(follows.userId, userId));

  if (artists.length === 0) {
    return;
  }

  await db.insert(follows).values(
    artists.map((artist) => ({
      userId,
      artistId: artist.id,
      provider: artist.provider,
      artist,
    })),
  );
}
