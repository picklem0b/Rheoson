# Rheoson

Free music app: Next.js web + Hono API, open catalogues, reels-style Discover.

## Layout

```
apps/web        Next.js App Router frontend (all UI lives here)
apps/api        Hono on Vercel: health + audio redirects
packages/db     Drizzle schema and Postgres client
packages/providers  MusicProvider adapters (Audius wired; Jamendo next)
packages/shared app constants and helpers
```

Dependency arrows only point from `apps/*` to `packages/*`.

## Naming (strict)

- No kebab-case anywhere, including filenames. Components are PascalCase
  (`TopBar.tsx`, `SettingRow.tsx`), hooks are camelCase with a `use` prefix
  (`usePlayer.ts`), everything else is camelCase plus a purpose suffix
  (`player.store.ts`, `audius.provider.ts`).
- shadcn writes kebab filenames. Immediately after `shadcn add`, rename
  `src/components/ui/x-y.tsx` to `XY.tsx` and fix imports.
- Routes are single words: `/login`, `/join`, `/settings/appearance`.
- Package names use a word scope: `@music/web`, `@music/db` — never `@music/web-app`.

## Commands

```
pnpm install
pnpm dev                 # web on :3000
pnpm --filter @music/web dev -- --hostname 0.0.0.0
pnpm typecheck           # every workspace
pnpm --filter @music/web build
pnpm --filter @music/db generate
```

## Rules

- Audio never streams through Vercel: `/stream/:provider/:id` returns a 307.
- One catalogue at a time while free tiers are being measured. Switch
  `activeProviderId` in `packages/providers/src/registry.ts`, never call an
  adapter directly from UI.
- Theming is four named themes (`midnight`, `ember`, `frost`, `clay`) driven by
  next-themes class names in `src/lib/themes.ts` and CSS blocks in `globals.css`.
  The header's moon/sun button is not a light/dark toggle: it swaps the current
  theme for its partner (`midnight`↔`frost`, `ember`↔`clay`) and reveals the new
  palette with a circular View Transition from the button (`modeViewSweep`),
  falling back to the portal `modeSweep` keyframes where View Transitions are
  unavailable.
- Settings are split by ownership: account settings live in the Profile tab and
  need Clerk + sync; `/settings` holds app settings that only touch localStorage
  on this device (`preferences.ts`, `searchHistory.ts`).
- A theme maps to exactly one class token. next-themes feeds that value straight
  to `classList.add()`, so a value with a space (`"dark theme-midnight"`) throws
  and silently breaks every switch.
- Secrets stay in `.env.local` / Vercel. Never commit them.
- Build one tab at a time and verify it before starting the next.
