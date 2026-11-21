import type { Track } from "@music/providers";
import { NextResponse } from "next/server";

import {
  areFriends,
  ensurePerson,
  friendIds,
  friendSince,
  isOnline,
  makeCode,
  makeId,
  type SocialDatabase,
  type StoredPerson,
  withDatabase,
} from "@/lib/friends/store";
import type {
  FriendIdentity,
  FriendMessage,
  FriendView,
  SocialSnapshot,
} from "@/lib/friends/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Identity = Partial<FriendIdentity> & { id?: string };

type FriendsBody =
  | ({
      action: "sync";
      me: string;
      nowPlaying?: FriendView["nowPlaying"];
      /** Set when the person hides their presence or pauses their activity. */
      hidden?: boolean;
      typingTo?: string | null;
    } & Identity)
  | { action: "invite"; me: string }
  | ({ action: "accept"; me: string; code: string } & Identity)
  | { action: "message"; me: string; to: string; text: string; track?: Track | null }
  | { action: "remove"; me: string; friend: string };

function snapshotFor(database: SocialDatabase, me: string, now = Date.now()): SocialSnapshot {
  const person = database.people[me];

  if (!person) {
    return { me: null, friends: [], invites: [], messages: [] };
  }

  const friends: FriendView[] = friendIds(database, me)
    .map((id) => database.people[id])
    .filter((friend): friend is StoredPerson => Boolean(friend))
    .map((friend) => ({
      id: friend.id,
      name: friend.name,
      handle: friend.handle,
      accent: friend.accent,
      online: isOnline(friend, now),
      lastSeenAt: friend.lastSeenAt,
      nowPlaying: friend.nowPlaying,
      typing: friend.typingTo === me && isOnline(friend, now),
      since: friendSince(database, me, friend.id),
    }))
    .sort((a, b) => {
      if (a.online !== b.online) {
        return a.online ? -1 : 1;
      }

      return b.lastSeenAt - a.lastSeenAt;
    });

  const messages: FriendMessage[] = database.messages
    .filter((message) => message.from === me || message.to === me)
    .slice(-300);

  return {
    me: { id: person.id, name: person.name, handle: person.handle, accent: person.accent },
    friends,
    invites: database.invites
      .filter((invite) => invite.from === me)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 8)
      .map((invite) => ({
        code: invite.code,
        createdAt: invite.createdAt,
        accepted: invite.acceptedBy.length > 0,
      })),
    messages,
  };
}

export async function GET(request: Request) {
  const me = new URL(request.url).searchParams.get("me")?.trim() ?? "";

  if (!me) {
    return NextResponse.json({ error: "Missing identity." }, { status: 400 });
  }

  const snapshot = await withDatabase((database) => snapshotFor(database, me));

  return NextResponse.json(snapshot);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as FriendsBody | null;

  if (!body || typeof body.me !== "string" || body.me.trim().length === 0) {
    return NextResponse.json({ error: "Missing identity." }, { status: 400 });
  }

  const me = body.me.trim();

  try {
    if (body.action === "sync") {
      const snapshot = await withDatabase((database) => {
        const now = Date.now();
        const person = ensurePerson(database, { ...body, id: me }, now);

        /* A sync is a heartbeat and profile update in one request. */
        person.name = body.name?.trim() || person.name;
        person.handle = body.handle?.trim() || person.handle;
        person.accent = body.accent || person.accent;
        person.lastSeenAt = body.hidden ? 0 : now;
        person.nowPlaying = body.hidden ? null : (body.nowPlaying ?? null);
        person.typingTo = body.hidden ? null : (body.typingTo ?? null);

        return snapshotFor(database, me, now);
      });

      return NextResponse.json(snapshot);
    }

    if (body.action === "invite") {
      const code = await withDatabase((database) => {
        ensurePerson(database, { ...body, id: me });
        const fresh = makeCode();

        database.invites.push({ code: fresh, from: me, createdAt: Date.now(), acceptedBy: [] });

        return fresh;
      });

      return NextResponse.json({ code });
    }

    if (body.action === "accept") {
      const code = body.code.trim().toLowerCase();

      const result = await withDatabase((database) => {
        const invite = database.invites.find((item) => item.code === code);

        if (!invite) {
          return { error: "That invite link has expired or was mistyped." as string };
        }

        if (invite.from === me) {
          return { error: "That is your own invite link." as string };
        }

        const now = Date.now();
        ensurePerson(database, { ...body, id: me }, now);
        ensurePerson(database, { id: invite.from });

        if (!areFriends(database, invite.from, me)) {
          database.friendships.push({
            id: makeId("friendship"),
            a: invite.from,
            b: me,
            createdAt: now,
          });
        }

        if (!invite.acceptedBy.includes(me)) {
          invite.acceptedBy.push(me);
        }

        const friend = database.people[invite.from];

        return {
          snapshot: snapshotFor(database, me, now),
          friendName: friend?.name ?? "Your new friend",
        };
      });

      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 404 });
      }

      return NextResponse.json(result);
    }

    if (body.action === "message") {
      const text = body.text.trim().slice(0, 800);
      const track = body.track ?? null;

      if (text.length === 0 && !track) {
        return NextResponse.json({ error: "Nothing to send." }, { status: 400 });
      }

      const result = await withDatabase((database) => {
        if (!areFriends(database, me, body.to)) {
          return { error: "You can only message friends." as string };
        }

        const message: FriendMessage = {
          id: makeId("message"),
          from: me,
          to: body.to,
          text,
          at: Date.now(),
          track,
        };

        database.messages.push(message);

        return { message };
      });

      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 403 });
      }

      return NextResponse.json(result);
    }

    if (body.action === "remove") {
      await withDatabase((database) => {
        database.friendships = database.friendships.filter(
          (friendship) =>
            !(
              (friendship.a === me && friendship.b === body.friend) ||
              (friendship.a === body.friend && friendship.b === me)
            ),
        );
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "The friends service could not answer." }, { status: 500 });
  }
}
