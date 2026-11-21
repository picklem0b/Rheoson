"use client";

import { useSyncExternalStore } from "react";

import { defaultProfile, getProfileSnapshot, subscribeToProfile } from "@/lib/profile";

export function useProfile() {
  return useSyncExternalStore(subscribeToProfile, getProfileSnapshot, () => defaultProfile);
}
