"use client";

import type { Track } from "@music/providers";
import { useEffect, useState, useSyncExternalStore } from "react";

import { captureEvent } from "@/lib/analytics";
import { requireAuth } from "@/lib/authGate";

import {
  emptyLibrary,
  getLibrarySnapshot,
  subscribeToLibrary,
  syncLibraryFromStorage,
  toggleLikedTrack,
} from "@/lib/library";
import {
  getPlaybackProgress,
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

/**
 * Saved tracks and account-owned playlists. Saving is the one library action
 * that asks for an account: a save that only exists in this browser would be
 * missing on the next device, so it is better to say so before writing it.
 */
export function useLibrary() {
  const library = useSyncExternalStore(subscribeToLibrary, getLibrarySnapshot, () => emptyLibrary);

  useEffect(() => {
    const sync = (event: StorageEvent) => syncLibraryFromStorage(event);
    window.addEventListener("storage", sync);

    return () => window.removeEventListener("storage", sync);
  }, []);

  const toggleSaved = (track: Track): boolean => {
    if (!requireAuth("save songs to your library")) {
      return false;
    }

    toggleLikedTrack(track);
    captureEvent("track_saved", { trackId: track.id, provider: track.provider });

    return true;
  };

  return {
    ...library,
    isSaved: (trackId: string) => library.liked.some((track) => track.id === trackId),
    toggleSaved,
    isLiked: (trackId: string) => library.liked.some((track) => track.id === trackId),
    toggleLiked: toggleSaved,
  };
}

/**
 * The audio element reports progress far more often than React should render,
 * so it is polled at a readable pace instead of pushed into the store.
 */
export function usePlaybackProgress(intervalMs = 400) {
  const { track } = usePreviewPlayer();
  const [progress, setProgress] = useState({ position: 0, duration: 0 });

  useEffect(() => {
    if (!track) {
      setProgress({ position: 0, duration: 0 });
      return;
    }

    const read = () => setProgress(getPlaybackProgress());
    read();

    const timer = window.setInterval(read, intervalMs);

    return () => window.clearInterval(timer);
  }, [track, intervalMs]);

  return progress;
}
