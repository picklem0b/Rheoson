<div align="center">

# Rheoson

**Free music, open catalogue, no subscription.**

A Spotify-Premium-shaped player for music that is already free to stream: Audius today, more providers behind the same adapter.

</div>

---

Rheoson V3 is the rewrite of [picklem0b/Rheoson](https://github.com/picklem0b/Rheoson) as a
modern TypeScript monorepo. It plays the open catalogue, keeps a real queue, and lets anyone listen
without an account — signing in is what makes saves, playlists, follows and settings follow you to
another device.

## What it does

- **Five tabs**: Home, Search, Discover (reels-style feed), Library, Profile.
- **A real player**: queue with reorder, shuffle, repeat, sleep timer, playback speed, volume,
  queue/shuffle/repeat restored across reloads, and Media Session so lock screens, headphone
  buttons and hardware media keys drive the same audio element.
- **Account-optional**: guests can play, search, browse and queue. Saving a track, following an
  artist or creating a playlist asks for a sign-in first, because that data has to exist on the
  next device too.
- **Cross-device sync**: likes, playlists, follows and app settings live in Postgres, merged on
  sign-in rather than overwriting either side.
- **Friends and blends**: invite links, polling chat, shared playlists.
- **Twelve settings screens**: four named themes, accents, density, contrast, fonts, text size,
  storage, shortcuts, diagnostics. Every switch has a consumer.

## Stack

| Piece     | Choice                                                   |
| --------- | -------------------------------------------------------- |
| Web       | Next.js 16 (App Router, React 19), Tailwind 4, Biome     |
| API       | Next route handlers; optional Hono service in `apps/api` |
| Database  | Postgres via Drizzle + Neon serverless driver            |
| Auth      | Clerk, with a guest-first gate                           |
| Analytics | PostHog (opt-in by env var, no autocapture)              |
| Catalogue | Audius through `packages/providers`                      |
| Hosting   | Vercel, deployed by GitHub Actions                       |

## Quick start

```bash
pnpm install
cp .env.example apps/web/.env.local   # optional: fill in what you have
pnpm dev                              # http://localhost:3000
```

Nothing is required to run: without provider keys it uses the public Audius API, and without Clerk
or `DATABASE_URL` it is a fully working guest app.

### Commands

```bash
pnpm dev                 # web on :3000
pnpm build               # build every workspace
pnpm typecheck           # every workspace
pnpm lint                # biome check
pnpm format              # biome format --write
pnpm --filter @music/db generate     # new migration from the schema
pnpm --filter @music/db exec drizzle-kit migrate
```

## Layout

```
apps/web            Next.js App Router app (all UI)
apps/api            optional Hono service (health, stream redirects)
packages/db         Drizzle schema, migrations, Neon client
packages/providers  MusicProvider adapters (Audius wired)
packages/shared     constants and formatting helpers
```

## Environment

| Variable                                                | Needed for                                  |
| ------------------------------------------------------- | ------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | accounts and sign-in                        |
| `DATABASE_URL`                                          | likes, playlists, follows and settings sync |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`   | product analytics                           |
| `AUDIUS_API_KEY`                                        | higher Audius rate limits                   |
| `NEXT_DEV_ORIGIN`                                       | the preview hostname `next dev` accepts     |

## Docs

- [Architecture](docs/ARCHITECTURE.md)
- [Accounts and sync](docs/AUTH.md)
- [Database](docs/DATABASE.md)
- [Deployment and CI/CD](docs/DEPLOYMENT.md)
- [Analytics](docs/ANALYTICS.md)
- [Merging with Rheoson `main`](docs/MERGE.md)
- [Privacy](docs/PRIVACY.md) · [Terms](docs/TERMS.md)

## Status

Tabs, player, settings, social layer, accounts, sync, CI and docs are in place. Playback is streamed
from the catalogue; offline downloads, the recommendation engine and the Android build from upstream
`main` are not ported yet — see [MERGE.md](docs/MERGE.md) for what a merge would take.

Audio is never proxied through the app: `/stream/:provider/:id` answers with a redirect.
