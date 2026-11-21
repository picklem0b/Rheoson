"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { useEffect } from "react";

import { usePageViewCapture } from "@/hooks/useAuthState";
import { captureEvent, identifyUser, initAnalytics, resetAnalytics } from "@/lib/analytics";
import { setAuthCapability, setAuthSession } from "@/lib/authGate";
import { startCloudSync } from "@/lib/cloudSync";

/**
 * The only place that talks to Clerk. It publishes the sign-in capability and
 * the current session into the plain store the rest of the app reads, and it
 * starts (or stops) account sync as the session changes.
 */
export function ClerkBridge() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const clerk = useClerk();

  usePageViewCapture();

  useEffect(() => {
    setAuthCapability(true, () => clerk.openSignIn({}));
    initAnalytics();
  }, [clerk]);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    setAuthSession(Boolean(isSignedIn));

    if (!isSignedIn || !userId) {
      resetAnalytics();

      return;
    }

    identifyUser(userId);
    captureEvent("signed_in");

    return startCloudSync();
  }, [isLoaded, isSignedIn, userId]);

  return null;
}
