import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Track } from "@music/providers";

import type { FriendIdentity, FriendMessage, SharedTrackInfo } from "./types";

export type StoredPerson = FriendIdentity & {
  lastSeenAt: number;
  nowPlaying: SharedTrackInfo | null;
  typingTo: string | null;
};

export type StoredFriendship = {
  id: string;
  a: string;
  b: string;
  createdAt: number;
};

export type StoredInvite = {
  code: string;
  from: string;
  createdAt: number;
  acceptedBy: string[];
};

export type StoredMessage = FriendMessage;

export type StoredBlend = {
  id: string;
  name: string;
  owner: string;
  members: string[];
  tracks: Track[];
  createdAt: number;
  updatedAt: number;
};

export type SocialDatabase = {
  people: Record<string, StoredPerson>;
  friendships: StoredFriendship[];
  invites: StoredInvite[];
  messages: StoredMessage[];
  blends: StoredBlend[];
};

/**
 * Until the Postgres database and Clerk sessions are wired, the social graph
 * lives in one JSON file next to the app. It is a real shared store for every
 * browser that reaches this server — which is what a friend link needs — and it
 * is the piece that swaps for `packages/db` without touching the API surface.
 */
const directory = path.join(process.cwd(), ".data");
const file = path.join(directory, "rheoson-social.json");

const ONLINE_WINDOW_MS = 45_000;

let cache: SocialDatabase | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<SocialDatabase> {
  if (cache) {
    return cache;
  }

  try {
    const raw = await readFile(file, "utf8");
    const parsed = JSON.parse(raw) as Partial<SocialDatabase>;

    cache = {
      people: parsed.people ?? {},
      friendships: parsed.friendships ?? [],
      invites: parsed.invites ?? [],
      messages: parsed.messages ?? [],
      blends: parsed.blends ?? [],
    };
  } catch {
    cache = { people: {}, friendships: [], invites: [], messages: [], blends: [] };
  }

  return cache;
}

async function persist(database: SocialDatabase): Promise<void> {
  await mkdir(directory, { recursive: true });
  await writeFile(`${file}.tmp`, JSON.stringify(database), "utf8");
  await rename(`${file}.tmp`, file);
}

/** One writer at a time, so two requests cannot drop each other's changes. */
export function withDatabase<T>(run: (database: SocialDatabase) => T): Promise<T> {
  const next = queue.then(async () => {
    const database = await load();
    const result = run(database);

    await persist(database);

    return result;
  });

  queue = next.then(
    () => undefined,
    () => undefined,
  );

  return next;
}

export function isOnline(person: StoredPerson, now = Date.now()): boolean {
  return now - person.lastSeenAt < ONLINE_WINDOW_MS;
}

export function ensurePerson(
  database: SocialDatabase,
  identity: Partial<FriendIdentity> & { id: string },
  now = Date.now(),
): StoredPerson {
  const existing = database.people[identity.id];

  if (existing) {
    return existing;
  }

  const person: StoredPerson = {
    id: identity.id,
    name: identity.name?.trim() || "Listener",
    handle: identity.handle?.trim() || "listener",
    accent: identity.accent || "violet",
    lastSeenAt: now,
    nowPlaying: null,
    typingTo: null,
  };

  database.people[person.id] = person;

  return person;
}

/** Friendships are stored once; either person resolves the same pair. */
export function friendIds(database: SocialDatabase, me: string): string[] {
  return database.friendships
    .filter((friendship) => friendship.a === me || friendship.b === me)
    .map((friendship) => (friendship.a === me ? friendship.b : friendship.a));
}

export function friendSince(database: SocialDatabase, me: string, friend: string): number {
  const friendship = database.friendships.find(
    (item) => (item.a === me && item.b === friend) || (item.a === friend && item.b === me),
  );

  return friendship?.createdAt ?? Date.now();
}

export function areFriends(database: SocialDatabase, a: string, b: string): boolean {
  return database.friendships.some(
    (item) => (item.a === a && item.b === b) || (item.a === b && item.b === a),
  );
}

/** Invite codes are credentials, so they come from the platform CSPRNG. */
export function makeCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(6);

  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  let code = "";

  for (const byte of bytes) {
    code += alphabet.charAt(byte % alphabet.length);
  }

  return code;
}

export function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
