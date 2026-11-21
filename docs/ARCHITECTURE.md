# Architecture

## Shape

```
apps/web ──▶ packages/providers ──▶ Audius
   │
   ├──▶ packages/shared
   └──▶ packages/db ──▶ Postgres (Neon serverless driver)
```

Dependency arrows only point from `apps/*` to `packages/*`. Providers know nothing about React;
the database package knows nothing about the UI.

### Workspaces

| Package              | Role                                                                      |
| -------------------- | ------------------------------------------------------------------------- |
| `apps/web`           | Every screen, every client store, the API routes that need `DATABASE_URL` |
| `apps/api`           | Optional Hono service: `/health`, `/stream/:provider/:id` (307 redirect)  |
| `packages/providers` | `MusicProvider` interface plus the Audius adapter and registry            |
| `packages/db`        | Drizzle schema, migrations and the Neon HTTP client                       |
| `packages/shared`    | App name, version, formatting helpers                                     |

`activeProviderId` in `packages/providers/src/registry.ts` selects the catalogue. UI never calls an
adapter directly: it calls the route, the route calls the registry. One catalogue at a time keeps
free-tier budgets measurable.

## Rendering

- The App Router layout is a server component; everything interactive is a client component.
- `AppShell` owns the header, the nav, the mini player and the panels. Now Playing is immersive and
  renders no chrome.
- Route handlers under `apps/web/src/app/api/*` do all catalogue and database work. Cancellable
  `AbortController` fetches in the client keep a fast tab switch from applying stale data.

## State

There is no global state library. Each domain is a module-level store with a snapshot plus a
listener set, consumed through `useSyncExternalStore`:

| Store           | File                                             | Persistence                                       |
| --------------- | ------------------------------------------------ | ------------------------------------------------- |
| Player          | `lib/previewPlayer.ts`                           | queue, shuffle, repeat, volume in localStorage    |
| Library         | `lib/library.ts`                                 | localStorage, mirrored to Postgres when signed in |
| Preferences     | `lib/preferences.ts` + `hooks/usePreferences.ts` | localStorage, mirrored when signed in             |
| Follows         | `lib/follows.ts`                                 | localStorage, mirrored when signed in             |
| Recents, stats  | `lib/recentTracks.ts`, `lib/listeningStats.ts`   | this device only                                  |
| Friends, blends | `lib/friends/client.ts`, `lib/blends/client.ts`  | app server JSON store today                       |
| Auth gate       | `lib/authGate.ts`                                | derived from the Clerk session                    |

Stores emit, components subscribe, and every write also lands in localStorage so a reload or a
second tab is consistent. `storage` events are adopted, not ignored.

## Audio

`previewPlayer` owns exactly one `HTMLAudioElement`.

- A stream URL is resolved lazily (`/api/track/:id`) and cached on the track.
- `emit()` persists the queue and pushes state into `Media Session` (metadata, playback state,
  position), so hardware controls and the UI never disagree.
- A play token guards every async load: a newer request wins and the older one returns silently.
- Hidden tracks cannot play from any entry point.

Audio does not stream through Vercel: a `307` sends the browser straight to the provider.

## Theming

Four named themes (`midnight`, `ember`, `frost`, `clay`) plus six accent hues. next-themes stores a
single class token per theme — a value with a space would throw inside `classList.add()` and silently
break every switch. The header button swaps a theme with its partner and reveals it with a View
Transition.

## Naming

Strict, project-wide:

- Components `PascalCase.tsx` (`TopBar.tsx`, `SettingRow.tsx`)
- Hooks `useThing.ts`
- Everything else camelCase with a purpose suffix (`player.store`-style: `audius.provider.ts`,
  `previewPlayer.ts`, `authGate.ts`)
- No kebab-case, including filenames and routes. shadcn output is renamed immediately.
