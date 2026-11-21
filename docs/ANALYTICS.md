# Analytics

PostHog, configured entirely by environment:

| Variable                   | Effect when unset                             |
| -------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_POSTHOG_KEY`  | The SDK is never imported and nothing is sent |
| `NEXT_PUBLIC_POSTHOG_HOST` | Defaults to `https://eu.i.posthog.com`        |

`lib/analytics.ts` imports `posthog-js` lazily, initialises it once, and exposes
`captureEvent`, `identifyUser` and `resetAnalytics`. A missing key makes all three no-ops.

`components/AnalyticsTracker.tsx` mounts in the root layout, outside the account provider: it
initialises the SDK and captures page views for every visitor, with or without Clerk. Only
identify/reset live in `ClerkBridge`, because only it knows the signed-in user.

## Configuration

- `autocapture: false` — no clicks, forms or element text are collected automatically.
- `capture_pageview: false`, `capture_pageleave: false` — page views are sent explicitly by
  `AnalyticsTracker`, which sends PostHog's standard `$pageview` once per route change; the SDK
  fills in `$current_url` and `$pathname`, so the app's own dashboards and web analytics work.
- `person_profiles: "identified_only"` — guests are never turned into person profiles.
- No session replay, no feature-flag evaluation, no surveys.

## Events

| Event               | Properties            | When                               |
| ------------------- | --------------------- | ---------------------------------- |
| `$pageview`         | `$current_url` (SDK)  | Every route change                 |
| `track_played`      | `trackId`, `provider` | A stream starts playing            |
| `track_saved`       | `trackId`, `provider` | A signed-in listener saves a track |
| `auth_prompt_shown` | `action`              | The guest gate opens               |
| `signed_in`         | —                     | Clerk reports a session            |

No email, display name, IP-derived location or free-text search query is sent.

## Identity

`identifyUser(userId)` is called with the Clerk user id on sign-in and `resetAnalytics()` runs on
sign-out, so a shared browser does not blend two accounts' events.

## Privacy

Analytics are product telemetry, not advertising: no third-party trackers, no ad networks, and the
data stays in the project's own PostHog instance. See [PRIVACY.md](PRIVACY.md).
