"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  getPlayerSnapshot,
  idlePlayerState,
  subscribeToPlayer,
  toggleTrack,
} from "@/lib/previewPlayer";
import {
  emptyRecents,
  getRecentSnapshot,
  subscribeToRecents,
  syncRecentTracksFromStorage,
} from "@/lib/recentTracks";

export function usePreviewPlayer() {
  const state = useSyncExternalStore(subscribeToPlayer, getPlayerSnapshot, () => idlePlayerState);

  return { ...state, toggle: toggleTrack };
}

export function useRecentTracks() {
  const tracks = useSyncExternalStore(subscribeToRecents, getRecentSnapshot, () => emptyRecents);

  useEffect(() => {
    const sync = (event: StorageEvent) => syncRecentTracksFromStorage(event);
    window.addEventListener("storage", sync);

    return () => window.removeEventListener("storage", sync);
  }, []);

  return tracks;
}
