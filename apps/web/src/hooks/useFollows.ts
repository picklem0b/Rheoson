"use client";

import type { Artist } from "@music/providers";
import { useSyncExternalStore } from "react";

import { requireAuth } from "@/lib/authGate";
import {
  emptyFollows,
  getFollowSnapshot,
  subscribeToFollows,
  toggleFollowedArtist,
} from "@/lib/follows";

export function useFollows() {
  const followed = useSyncExternalStore(subscribeToFollows, getFollowSnapshot, () => emptyFollows);

  return {
    followed,
    count: followed.length,
    isFollowing: (artistId: string | null | undefined) =>
      Boolean(artistId && followed.some((artist) => artist.id === artistId)),
    /* Following is account state: it has to survive the next device. */
    toggle: (artist: Artist) => {
      if (!requireAuth("follow artists")) {
        return;
      }

      toggleFollowedArtist(artist);
    },
  };
}
