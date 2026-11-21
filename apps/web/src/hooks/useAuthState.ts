"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { getAuthSnapshot, idleAuthSnapshot, requestSignIn, subscribeToAuth } from "@/lib/authGate";

/** Read the guest/signed-in state anywhere without a Clerk provider. */
export function useAuthState() {
  return useSyncExternalStore(subscribeToAuth, getAuthSnapshot, () => idleAuthSnapshot);
}

export function useSignedIn(): boolean {
  return useAuthState().signedIn;
}

export function useSignInRequest(): () => void {
  return requestSignIn;
}

/** One page view per route change, sent through the analytics wrapper. */
export function usePageViewCapture(): void {
  const pathname = usePathname();

  useEffect(() => {
    void import("@/lib/analytics").then(({ captureEvent }) => {
      captureEvent("page_view", { path: pathname });
    });
  }, [pathname]);
}
