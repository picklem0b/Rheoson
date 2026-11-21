import type { PostHog } from "posthog-js";

/**
 * Product analytics, and nothing else: no autocapture, no session replay, no
 * pageleave beacon. The SDK is loaded lazily and only when a project key is
 * configured, so a fresh clone sends nothing anywhere.
 */
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com";

let client: PostHog | null = null;
let booting: Promise<void> | null = null;

export function analyticsEnabled(): boolean {
  return Boolean(key);
}

export function initAnalytics(): void {
  if (!key || typeof window === "undefined" || booting || client) {
    return;
  }

  booting = import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(key, {
        api_host: host,
        capture_pageview: false,
        capture_pageleave: false,
        autocapture: false,
        person_profiles: "identified_only",
        persistence: "localStorage",
      });
      client = posthog;
    })
    .catch(() => {
      booting = null;
    });
}

export function captureEvent(event: string, properties?: Record<string, unknown>): void {
  if (!key) {
    return;
  }

  if (client) {
    client.capture(event, properties);

    return;
  }

  initAnalytics();
  void booting?.then(() => client?.capture(event, properties));
}

export function identifyUser(userId: string, properties?: Record<string, unknown>): void {
  if (!key) {
    return;
  }

  initAnalytics();
  void booting?.then(() => client?.identify(userId, properties));
}

export function resetAnalytics(): void {
  client?.reset();
}
