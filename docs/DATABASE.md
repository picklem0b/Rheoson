# Database

Postgres, accessed through Drizzle ORM and the Neon HTTP driver. The schema lives in
`packages/db/src/schema.ts`; generated SQL lives in `packages/db/drizzle/`.

## Tables

| Table              | Key                                 | What it holds                                                                       |
| ------------------ | ----------------------------------- | ----------------------------------------------------------------------------------- |
| `users`            | `id` (Clerk user id)                | Email, display name, avatar. A sync upserts the row; a Clerk webhook will enrich it |
| `likes`            | `(user_id, provider, track_id)`     | One saved track, plus the whole `Track` as jsonb                                    |
| `playlists`        | `id` (client-generated)             | Name, owner, creation time in ms                                                    |
| `playlist_tracks`  | `(playlist_id, provider, track_id)` | Position plus the whole `Track`                                                     |
| `follows`          | `(user_id, provider, artist_id)`    | One followed artist as jsonb                                                        |
| `user_preferences` | `user_id`                           | Validated settings blob                                                             |

Design notes:

- Tracks are provider-owned. Storing the full track as jsonb means a restored library renders and
  plays without a catalogue round-trip, and a catalogue that changes shape cannot orphan a row.
- Playlist ids come from the client (`crypto.randomUUID()`), so a playlist's deep link survives a
  sign-in on another device.
- Every child row cascades from `users`, so deleting an account deletes its data.
- Settings are stored as one validated object: `parsePreferences` is the only way in, for both the
  local reader and the sync route.

## Migrations

```bash
pnpm --filter @music/db generate      # schema -> SQL, after editing schema.ts
pnpm --filter @music/db exec drizzle-kit migrate   # apply to DATABASE_URL
```

CI fails if `generate` would touch the folder (`git diff --exit-code -- packages/db/drizzle`), so a
schema change without its migration cannot merge. The deploy workflow runs `migrate` against the
production database before the new build goes live.

## Local development

Any Postgres works — Docker, Neon, or a local cluster:

```bash
docker run --rm -p 5432:5432 -e POSTGRES_PASSWORD=rheoson postgres:17
export DATABASE_URL=postgresql://postgres:rheoson@localhost:5432/postgres
pnpm --filter @music/db exec drizzle-kit migrate
```

`DATABASE_URL` is only read by the sync routes and by drizzle-kit. The app builds and runs without
it; the routes answer `503`.

## What is intentionally not in the database

Recently played, listening stats, streaks, the play queue, hidden tracks, friend messages and
blends. The first five are device-local by design (high write frequency, low cross-device value).
Friends and blends are still served from a JSON file store and are the next migration.
