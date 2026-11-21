import type { Track } from "@music/providers";
import { readPreferences } from "../preferences";
import { getPlayerSnapshot } from "../previewPlayer";
import { getProfileSnapshot } from "../profile";
import {
  emptySocialSnapshot,
  type FriendIdentity,
  type FriendMessage,
  type SocialSnapshot,
} from "./types";

const ID_KEY = "rheoson-friend-id";
const SYNC_INTERVAL_MS = 5_000;

export type SocialState = SocialSnapshot & {
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  /** The conversation currently open, so others see a typing indicator. */
  typingTo: string | null;
};

export const emptySocialState: SocialState = {
  ...emptySocialSnapshot,
  status: "idle",
  error: null,
  typingTo: null,
};

let state: SocialState = emptySocialState;
let identityId: string | null = null;
let subscribers = 0;
let timer: number | null = null;
let inFlight: Promise<void> | null = null;
let typingTo: string | null = null;
const listeners = new Set<() => void>();

function emit(next: Partial<SocialState>): void {
  state = { ...state, ...next };

  for (const listener of listeners) {
    listener();
  }
}

/** The stable id this browser is known by. It is anonymous until sign-in exists. */
export function ensureFriendId(): string {
  if (identityId) {
    return identityId;
  }

  if (typeof window === "undefined") {
    return "";
  }

  try {
    const stored = window.localStorage.getItem(ID_KEY);

    if (stored) {
      identityId = stored;

      return stored;
    }

    const fresh =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `friend-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    window.localStorage.setItem(ID_KEY, fresh);
    identityId = fresh;

    return fresh;
  } catch {
    identityId = `friend-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    return identityId;
  }
}

export function friendIdentity(): FriendIdentity {
  const profile = getProfileSnapshot();

  return {
    id: ensureFriendId(),
    name: profile.displayName,
    handle: profile.handle,
    accent: profile.accent,
  };
}

/** Forgets this browser's anonymous identity; the next sync mints a new one. */
export function resetFriendIdentity(): void {
  identityId = null;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(ID_KEY);
    } catch {
      // Storage can be unavailable; the in-memory reset still works.
    }
  }

  emit({ ...emptySocialState });
  void syncSocial();
}

export function friendInviteUrl(code: string): string {
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  return `${origin}/chat?invite=${code}`;
}

export function whatsappInviteUrl(code: string, inviterName: string): string {
  const text = `${inviterName} sent you a Rheoson friends link. Tap it to accept and start sharing music: ${friendInviteUrl(code)}`;

  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

async function readJson(response: Response): Promise<Record<string, unknown> | null> {
  return (await response.json().catch(() => null)) as Record<string, unknown> | null;
}

function sharedTrack(track: Track | null) {
  if (!track) {
    return null;
  }

  return {
    id: track.id,
    title: track.title,
    artist: track.artist,
    artworkUrl: track.artworkUrl,
  };
}

/** Presence, name and the track on the player, in one request. */
export function syncSocial(): Promise<void> {
  if (inFlight) {
    return inFlight;
  }

  const me = ensureFriendId();

  if (!me) {
    return Promise.resolve();
  }

  const profile = getProfileSnapshot();
  const track = getPlayerSnapshot().track;
  const preferences = readPreferences();
  const sharing = !preferences.pauseActivity && preferences.activityVisibility === "friends";

  inFlight = fetch("/api/friends", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      action: "sync",
      me,
      name: sharing && preferences.shareProfileName ? profile.displayName : "Listener",
      handle: sharing && preferences.shareProfileName ? profile.handle : "listener",
      accent: profile.accent,
      nowPlaying: sharing && preferences.shareNowPlaying ? sharedTrack(track) : null,
      typingTo: sharing && preferences.shareTyping ? typingTo : null,
      hidden: !sharing || !preferences.sharePresence,
    }),
  })
    .then(async (response) => {
      const payload = await readJson(response);

      if (!response.ok) {
        throw new Error((payload?.error as string | undefined) ?? "Friends are unavailable.");
      }

      emit({
        status: "ready",
        error: null,
        me: (payload?.me as SocialState["me"]) ?? null,
        friends: (payload?.friends as SocialState["friends"]) ?? [],
        invites: (payload?.invites as SocialState["invites"]) ?? [],
        messages: (payload?.messages as SocialState["messages"]) ?? [],
      });
    })
    .catch((cause: unknown) => {
      emit({
        status: state.status === "ready" ? "ready" : "error",
        error: cause instanceof Error ? cause.message : "Friends are unavailable.",
      });
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

/** Refcounted: several screens read friends, one poller serves them all. */
export function startSocialSync(): () => void {
  subscribers += 1;

  if (subscribers === 1) {
    void syncSocial();
    timer = window.setInterval(() => void syncSocial(), SYNC_INTERVAL_MS);

    window.addEventListener("focus", syncSocial);
  }

  return () => {
    subscribers = Math.max(0, subscribers - 1);

    if (subscribers === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
      window.removeEventListener("focus", syncSocial);
    }
  };
}

export function subscribeToSocial(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getSocialSnapshot(): SocialState {
  return state;
}

export function setTypingTo(friendId: string | null): void {
  if (typingTo === friendId) {
    return;
  }

  typingTo = friendId;
  emit({ typingTo: friendId });
  void syncSocial();
}

export async function createFriendInvite(): Promise<string> {
  const me = ensureFriendId();
  const response = await fetch("/api/friends", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "invite", me }),
  });

  const payload = await readJson(response);

  if (!response.ok || typeof payload?.code !== "string") {
    throw new Error((payload?.error as string | undefined) ?? "Could not create an invite.");
  }

  await syncSocial();

  return payload.code;
}

export async function acceptFriendInvite(code: string): Promise<string> {
  const me = ensureFriendId();
  const profile = getProfileSnapshot();
  const response = await fetch("/api/friends", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      action: "accept",
      me,
      code,
      name: profile.displayName,
      handle: profile.handle,
      accent: profile.accent,
    }),
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw new Error((payload?.error as string | undefined) ?? "That invite could not be accepted.");
  }

  if (payload?.snapshot) {
    emit({ ...(payload.snapshot as SocialSnapshot), status: "ready", error: null });
  } else {
    await syncSocial();
  }

  return typeof payload?.friendName === "string" ? payload.friendName : "Your new friend";
}

export async function sendFriendMessage(
  to: string,
  text: string,
  track?: Track | null,
): Promise<void> {
  const me = ensureFriendId();
  const response = await fetch("/api/friends", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "message", me, to, text, track: track ?? null }),
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw new Error((payload?.error as string | undefined) ?? "That message did not send.");
  }

  const message = payload?.message as FriendMessage | undefined;

  if (message) {
    emit({ messages: [...state.messages, message] });
  }
}

export async function removeFriend(friendId: string): Promise<void> {
  const me = ensureFriendId();
  await fetch("/api/friends", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "remove", me, friend: friendId }),
  });

  emit({
    friends: state.friends.filter((friend) => friend.id !== friendId),
    messages: state.messages.filter(
      (message) => message.from !== friendId && message.to !== friendId,
    ),
  });
}
