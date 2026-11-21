"use client";

import { useEffect } from "react";

import { usePageViewCapture } from "@/hooks/useAuthState";
import { initAnalytics } from "@/lib/analytics";

/**
 * Boots product analytics and records page views for every visitor. It sits
 * outside the account provider on purpose: analytics is configured by
 * `NEXT_PUBLIC_POSTHOG_KEY` alone, so a deployment without Clerk keys must
 * still track. Identifying (and resetting) the person stays in ClerkBridge,
 * which is the only code that knows who is signed in.
 */
export function AnalyticsTracker() {
  useEffect(() => {
    initAnalytics();
  }, []);

  usePageViewCapture();

  return null;
}
