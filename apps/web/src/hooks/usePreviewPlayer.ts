"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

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

/** Saved tracks and local playlists, shared by every save button in the app. */
export function useLibrary() {
  const library = useSyncExternalStore(subscribeToLibrary, getLibrarySnapshot, () => emptyLibrary);

  useEffect(() => {
    const sync = (event: StorageEvent) => syncLibraryFromStorage(event);
    window.addEventListener("storage", sync);

    return () => window.removeEventListener("storage", sync);
  }, []);

  return {
    ...library,
    isSaved: (trackId: string) => library.liked.some((track) => track.id === trackId),
    toggleSaved: toggleLikedTrack,
    isLiked: (trackId: string) => library.liked.some((track) => track.id === trackId),
    toggleLiked: toggleLikedTrack,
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
