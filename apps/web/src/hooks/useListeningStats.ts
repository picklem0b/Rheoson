"use client";

import { useSyncExternalStore } from "react";

import {
  clearListeningStats,
  emptyListeningStats,
  getListeningStatsSnapshot,
  subscribeToListeningStats,
} from "@/lib/listeningStats";

export function useListeningStats() {
  const stats = useSyncExternalStore(
    subscribeToListeningStats,
    getListeningStatsSnapshot,
    () => emptyListeningStats,
  );

  return { ...stats, clear: clearListeningStats };
}
