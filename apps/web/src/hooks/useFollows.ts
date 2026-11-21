"use client";

import type { Artist } from "@music/providers";
import { useSyncExternalStore } from "react";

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
    toggle: (artist: Artist) => toggleFollowedArtist(artist),
  };
}
