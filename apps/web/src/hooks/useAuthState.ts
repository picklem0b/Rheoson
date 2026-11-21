"use client";

import { useSyncExternalStore } from "react";

import { getAuthSnapshot, idleAuthSnapshot, subscribeToAuth } from "@/lib/authGate";

/** Read the guest/signed-in state anywhere without a Clerk provider. */
export function useAuthState() {
  return useSyncExternalStore(subscribeToAuth, getAuthSnapshot, () => idleAuthSnapshot);
}
