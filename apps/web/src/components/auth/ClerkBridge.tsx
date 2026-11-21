"use client";

import { useAuth, useClerk } from "@clerk/nextjs";
import { useEffect } from "react";

import { captureEvent, identifyUser, resetAnalytics } from "@/lib/analytics";
import { setAuthCapability, setAuthSession } from "@/lib/authGate";
import { startCloudSync } from "@/lib/cloudSync";

/**
 * The only place that talks to Clerk. It publishes the sign-in capability and
 * the current session into the plain store the rest of the app reads, and it
 * starts (or stops) account sync as the session changes. Analytics boot and
 * page views live in AnalyticsTracker, so they do not depend on this provider.
 */
export function ClerkBridge() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const clerk = useClerk();

  useEffect(() => {
    setAuthCapability(true, () => clerk.openSignIn({}));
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
