"use client";

import { useSyncExternalStore } from "react";

import {
  clearHiddenTracks,
  emptyHiddenTracks,
  getHiddenSnapshot,
  hideTrack,
  subscribeToHidden,
  unhideTrack,
} from "@/lib/hiddenTracks";

export function useHiddenTracks() {
  const hidden = useSyncExternalStore(
    subscribeToHidden,
    getHiddenSnapshot,
    () => emptyHiddenTracks,
  );

  return {
    hidden,
    isHidden: (trackId: string) => hidden.includes(trackId),
    hide: hideTrack,
    unhide: unhideTrack,
    clear: clearHiddenTracks,
  };
}
