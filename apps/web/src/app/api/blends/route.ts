import type { Track } from "@music/providers";
import { NextResponse } from "next/server";

import {
  ensurePerson,
  makeId,
  type SocialDatabase,
  type StoredBlend,
  type StoredPerson,
  withDatabase,
} from "@/lib/friends/store";
import type { Blend } from "@/lib/friends/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type BlendBody =
  | {
      action: "create";
      me: string;
      name: string;
      members?: string[];
      tracks?: Track[];
      handle?: string;
      accent?: string;
    }
  | { action: "addTrack"; me: string; blendId: string; track: Track }
  | { action: "removeTrack"; me: string; blendId: string; trackId: string }
  | { action: "rename"; me: string; blendId: string; name: string }
  | { action: "delete"; me: string; blendId: string };

function toBlend(database: SocialDatabase, raw: StoredBlend): Blend {
  return {
    id: raw.id,
    name: raw.name,
    owner: raw.owner,
    members: raw.members
      .map((id) => database.people[id])
      .filter((person): person is StoredPerson => Boolean(person))
      .map((person) => ({
        id: person.id,
        name: person.name,
        handle: person.handle,
        accent: person.accent,
      })),
    tracks: raw.tracks,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const me = params.get("me")?.trim() ?? "";
  const id = params.get("id")?.trim() ?? "";

  if (!me) {
    return NextResponse.json({ error: "Missing identity." }, { status: 400 });
  }

  const blends = await withDatabase((database) =>
    database.blends
      .filter((blend) => blend.members.includes(me))
      .filter((blend) => (id ? blend.id === id : true))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((blend) => toBlend(database, blend)),
  );

  return NextResponse.json({ blends });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as BlendBody | null;

  if (!body || typeof body.me !== "string" || body.me.trim().length === 0) {
    return NextResponse.json({ error: "Missing identity." }, { status: 400 });
  }

  const me = body.me.trim();

  try {
    if (body.action === "create") {
      const name = body.name.trim().slice(0, 48) || "New blend";
      const members = [...new Set([me, ...(body.members ?? []).filter((member) => member !== me)])];

      const blend = await withDatabase((database) => {
        ensurePerson(database, { ...body, id: me });
        const now = Date.now();

        const raw = {
          id: makeId("blend"),
          name,
          owner: me,
          members,
          tracks: (body.tracks ?? []).slice(0, 200),
          createdAt: now,
          updatedAt: now,
        };

        database.blends.push(raw);

        return toBlend(database, raw);
      });

      return NextResponse.json({ blend });
    }

    const result = await withDatabase((database) => {
      const blend = database.blends.find((item) => item.id === body.blendId);

      if (!blend?.members.includes(me)) {
        return { error: "That blend is not yours to change." as string };
      }

      if (body.action === "addTrack") {
        if (!blend.tracks.some((track) => track.id === body.track.id)) {
          blend.tracks = [...blend.tracks, body.track];
          blend.updatedAt = Date.now();
        }

        return { blend: toBlend(database, blend) };
      }

      if (body.action === "removeTrack") {
        blend.tracks = blend.tracks.filter((track) => track.id !== body.trackId);
        blend.updatedAt = Date.now();

        return { blend: toBlend(database, blend) };
      }

      if (body.action === "rename") {
        if (blend.owner !== me) {
          return { error: "Only the person who started it can rename a blend." as string };
        }

        blend.name = body.name.trim().slice(0, 48) || blend.name;
        blend.updatedAt = Date.now();

        return { blend: toBlend(database, blend) };
      }

      if (body.action === "delete") {
        if (blend.owner !== me) {
          return { error: "Only the person who started it can delete a blend." as string };
        }

        database.blends = database.blends.filter((item) => item.id !== blend.id);

        return { deleted: true };
      }

      return { error: "Unknown action." as string };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 403 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Blends could not answer." }, { status: 500 });
  }
}
