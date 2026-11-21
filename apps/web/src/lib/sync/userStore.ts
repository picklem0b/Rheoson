import type { Database } from "@music/db";
import { users } from "@music/db";
import { eq } from "drizzle-orm";

/** The subset of a Clerk `user` object the app actually stores. */
export type ClerkProfile = {
  id: string;
  email_addresses?: { id: string; email_address: string }[];
  primary_email_address_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  username?: string | null;
  image_url?: string | null;
};

function fullName(profile: ClerkProfile): string {
  const name = [profile.first_name, profile.last_name]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(" ");

  return name || profile.username?.trim() || "Listener";
}

function primaryEmail(profile: ClerkProfile): string | null {
  const addresses = profile.email_addresses ?? [];
  const primary =
    addresses.find((address) => address.id === profile.primary_email_address_id) ?? addresses[0];

  return primary?.email_address ?? null;
}

/** `user.created` / `user.updated`: one row per Clerk id, always current. */
export async function upsertUser(db: Database, profile: ClerkProfile): Promise<void> {
  const values = {
    id: profile.id,
    email: primaryEmail(profile),
    displayName: fullName(profile).slice(0, 80),
    imageUrl: profile.image_url ?? null,
    updatedAt: new Date(),
  };

  await db
    .insert(users)
    .values(values)
    .onConflictDoUpdate({
      target: users.id,
      set: {
        email: values.email,
        displayName: values.displayName,
        imageUrl: values.imageUrl,
        updatedAt: values.updatedAt,
      },
    });
}

/** `user.deleted`: likes, playlists, follows and settings cascade with the row. */
export async function deleteUser(db: Database, userId: string): Promise<void> {
  await db.delete(users).where(eq(users.id, userId));
}
