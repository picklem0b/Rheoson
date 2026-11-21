import type { Track } from "@music/providers";

import { ensureFriendId } from "../friends/client";
import type { Blend } from "../friends/types";
import { getProfileSnapshot } from "../profile";

export type BlendState = {
  blends: Blend[];
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
};

export const emptyBlendState: BlendState = { blends: [], status: "idle", error: null };

let state: BlendState = emptyBlendState;
let subscribers = 0;
let timer: number | null = null;
let inFlight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: Partial<BlendState>): void {
  state = { ...state, ...next };

  for (const listener of listeners) {
    listener();
  }
}

async function readJson(response: Response): Promise<Record<string, unknown> | null> {
  return (await response.json().catch(() => null)) as Record<string, unknown> | null;
}

export function getBlendSnapshot(): BlendState {
  return state;
}

export function subscribeToBlends(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function refreshBlends(): Promise<void> {
  if (inFlight) {
    return inFlight;
  }

  const me = ensureFriendId();

  if (!me) {
    return Promise.resolve();
  }

  inFlight = fetch(`/api/blends?me=${encodeURIComponent(me)}`, { cache: "no-store" })
    .then(async (response) => {
      const payload = await readJson(response);

      if (!response.ok) {
        throw new Error((payload?.error as string | undefined) ?? "Blends are unavailable.");
      }

      emit({
        status: "ready",
        error: null,
        blends: (payload?.blends as Blend[]) ?? [],
      });
    })
    .catch((cause: unknown) => {
      emit({
        status: state.status === "ready" ? "ready" : "error",
        error: cause instanceof Error ? cause.message : "Blends are unavailable.",
      });
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

export function startBlendSync(): () => void {
  subscribers += 1;

  if (subscribers === 1) {
    void refreshBlends();
    timer = window.setInterval(() => void refreshBlends(), 8_000);
  }

  return () => {
    subscribers = Math.max(0, subscribers - 1);

    if (subscribers === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };
}

async function post(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const me = ensureFriendId();
  const profile = getProfileSnapshot();
  const response = await fetch("/api/blends", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      me,
      name: profile.displayName,
      handle: profile.handle,
      accent: profile.accent,
      ...body,
    }),
  });

  const payload = await readJson(response);

  if (!response.ok) {
    throw new Error((payload?.error as string | undefined) ?? "Blends could not answer.");
  }

  return payload ?? {};
}

function upsert(blend: Blend): void {
  const exists = state.blends.some((item) => item.id === blend.id);

  emit({
    blends: exists
      ? state.blends.map((item) => (item.id === blend.id ? blend : item))
      : [blend, ...state.blends],
    status: "ready",
  });
}

export async function createBlend(input: {
  name: string;
  members: string[];
  tracks: Track[];
}): Promise<Blend> {
  const payload = await post({ action: "create", ...input });
  const blend = payload.blend as Blend;

  upsert(blend);

  return blend;
}

export async function addTrackToBlend(blendId: string, track: Track): Promise<Blend> {
  const payload = await post({ action: "addTrack", blendId, track });
  const blend = payload.blend as Blend;

  upsert(blend);

  return blend;
}

export async function removeTrackFromBlend(blendId: string, trackId: string): Promise<Blend> {
  const payload = await post({ action: "removeTrack", blendId, trackId });
  const blend = payload.blend as Blend;

  upsert(blend);

  return blend;
}

export async function renameBlend(blendId: string, name: string): Promise<void> {
  const payload = await post({ action: "rename", blendId, name });

  if (payload.blend) {
    upsert(payload.blend as Blend);
  }
}

export async function deleteBlend(blendId: string): Promise<void> {
  await post({ action: "delete", blendId });

  emit({ blends: state.blends.filter((blend) => blend.id !== blendId) });
}
