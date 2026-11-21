import { NextResponse } from "next/server";
import { Webhook } from "svix";

import { database } from "@/lib/sync/session";
import { type ClerkProfile, deleteUser, upsertUser } from "@/lib/sync/userStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ClerkEvent = {
  type: string;
  data: ClerkProfile & { id?: string };
};

/**
 * Clerk -> Postgres. Sign-in works without this route (a sync upserts the id),
 * but the webhook is what keeps the email, display name and avatar current and
 * what deletes an account's rows when the Clerk user is deleted.
 *
 * Configure it in Clerk Dashboard -> Webhooks with the events
 * `user.created`, `user.updated` and `user.deleted`, pointing at
 * https://<origin>/api/webhooks/clerk.
 */
export async function POST(request: Request) {
  const db = database();

  if (!db) {
    return NextResponse.json(
      { error: "The user store is not configured on this deployment." },
      { status: 503 },
    );
  }

  const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;

  if (!secret) {
    return NextResponse.json(
      { error: "CLERK_WEBHOOK_SIGNING_SECRET is not set." },
      { status: 503 },
    );
  }

  const payload = await request.text();
  const headers = {
    "svix-id": request.headers.get("svix-id") ?? "",
    "svix-timestamp": request.headers.get("svix-timestamp") ?? "",
    "svix-signature": request.headers.get("svix-signature") ?? "",
  };

  let event: ClerkEvent;

  try {
    /* Signature verification is the whole security model here: an unsigned
       request could otherwise delete any account. */
    event = new Webhook(secret).verify(payload, headers) as unknown as ClerkEvent;
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    if (event.type === "user.created" || event.type === "user.updated") {
      if (!event.data?.id) {
        return NextResponse.json({ error: "The event has no user id." }, { status: 400 });
      }

      await upsertUser(db, { ...event.data, id: event.data.id });
    } else if (event.type === "user.deleted") {
      if (event.data?.id) {
        await deleteUser(db, event.data.id);
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    /* A 5xx makes svix retry; a 2xx would silently drop the profile change. */
    return NextResponse.json({ error: "The user row could not be written." }, { status: 500 });
  }
}
