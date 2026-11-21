"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { captureEvent, initAnalytics } from "@/lib/analytics";

/**
 * Boots product analytics and records page views for every visitor. It sits
 * outside the account provider on purpose: analytics is configured by
 * `NEXT_PUBLIC_POSTHOG_KEY` alone, so a deployment without Clerk keys must
 * still track. Identifying (and resetting) the person stays in ClerkBridge,
 * which is the only code that knows who is signed in.
 */
export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    // `$pageview` is the event PostHog's own insights and web analytics read;
    // `$current_url` comes from the SDK, the path is passed so this effect is
    // keyed by the route as well.
    captureEvent("$pageview", { $pathname: pathname });
  }, [pathname]);

  return null;
}
