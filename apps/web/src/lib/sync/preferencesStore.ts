import type { Database } from "@music/db";
import { userPreferences, users } from "@music/db";
import { eq } from "drizzle-orm";

import type { Preferences } from "../preferences";

export async function loadPreferences(db: Database, userId: string): Promise<Preferences | null> {
  const [row] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  return row ? (row.data as Preferences) : null;
}

export async function savePreferences(
  db: Database,
  userId: string,
  preferences: Preferences,
): Promise<void> {
  await db.insert(users).values({ id: userId }).onConflictDoNothing();
  await db
    .insert(userPreferences)
    .values({ userId, data: preferences })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: { data: preferences, updatedAt: new Date() },
    });
}
