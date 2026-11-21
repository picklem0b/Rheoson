"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  addTrackToBlend,
  createBlend,
  deleteBlend,
  emptyBlendState,
  getBlendSnapshot,
  refreshBlends,
  removeTrackFromBlend,
  renameBlend,
  startBlendSync,
  subscribeToBlends,
} from "@/lib/blends/client";

export function useBlends() {
  const state = useSyncExternalStore(subscribeToBlends, getBlendSnapshot, () => emptyBlendState);

  useEffect(() => startBlendSync(), []);

  return {
    ...state,
    create: createBlend,
    addTrack: addTrackToBlend,
    removeTrack: removeTrackFromBlend,
    rename: renameBlend,
    remove: deleteBlend,
    refresh: refreshBlends,
  };
}
