# Merging V3 with Rheoson `main`

Short answer: **a plain `git merge upstream/main` lands almost cleanly and produces a repository
with two complete applications.** The conflicts are not in the code — the trees barely overlap —
they are in the files both projects claim as their own, and in the fact that the two stacks cannot
share a data model.

Inspected: `picklem0b/Rheoson` `main` at `3d48e63` (2026-10-29).

## What each side is

|                 | Upstream `main`                                    | This branch (V3)                                  |
| --------------- | -------------------------------------------------- | ------------------------------------------------- |
| Web             | Vite + React 18 SPA in `web/`                      | Next.js 16 App Router in `apps/web/`              |
| API             | FastAPI + Python 3.13 in `api/`                    | Next route handlers, optional Hono in `apps/api/` |
| Data            | MongoDB (users, likes, plays, recs)                | Postgres + Drizzle in `packages/db/`              |
| Audio           | yt-dlp downloads, local library                    | streamed from Audius                              |
| Realtime        | Socket.IO                                          | 5 s polling                                       |
| Auth            | Clerk                                              | Clerk (guest-first gate)                          |
| Mobile          | Capacitor Android APK                              | web only                                          |
| Docs            | 25 files in `docs/`                                | this folder                                       |
| CI              | `ci.yml`, `build-apk.yml`, `deploy-pages.yml`      | `ci.yml`, `deploy.yml`                            |
| Deploy          | Docker, Caddy, nginx, Render                       | Vercel + GitHub Actions                           |
| Package manager | npm (`web/package-lock.json`) + uv (`api/uv.lock`) | pnpm (`pnpm-lock.yaml`)                           |

## Files that will conflict

| Path                                                                                       | Conflict               | Why                                                               |
| ------------------------------------------------------------------------------------------ | ---------------------- | ----------------------------------------------------------------- |
| `README.md`                                                                                | content, both modified | Two different products and quick starts                           |
| `AGENTS.md`                                                                                | content, both modified | Different rules: V3 bans kebab-case filenames, upstream has them  |
| `.github/workflows/ci.yml`                                                                 | add/add                | Both define a CI workflow with the same filename                  |
| `docs/README.md`                                                                           | add/add                | Both directories have an index                                    |
| `docs/ARCHITECTURE.md`, `DEPLOYMENT.md`, `AUTH.md`, `PRIVACY.md`, `TERMS.md`, `ROADMAP.md` | add/add                | Same filenames, describing different systems                      |
| `.gitignore`                                                                               | usually auto-merges    | Watch for `web/`, `api/` and `.next` entries surviving both sides |
| `LICENSE`                                                                                  | none (ours missing)    | Upstream's Apache-2.0 comes in unchanged; keep it                 |

## Files that merge cleanly but then break

| Path                                                                    | Problem                                                                                                                                           |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docker-compose*.yml`, `Caddyfile`, `nginx/`, `render.yaml`, `Makefile` | They mount `web/`, `api/` and `music/`; after a merge those paths still exist, so nothing looks broken until someone deploys and gets the old app |
| `web/package-lock.json` + `pnpm-lock.yaml`                              | Two lockfiles, two package managers, one repository                                                                                               |
| `apps/web` and `web`                                                    | Two front ends, both claiming `/`, `/library`, `/artist/:id`; whichever host maps first wins                                                      |
| `apps/api` and `api`                                                    | Two APIs with different routes and auth models                                                                                                    |
| `packages/db` and Mongo collections                                     | The same domain (likes, playlists, follows) modelled twice with no bridge                                                                         |
| `docs/` links in the app                                                | `settings/privacy` links to `docs/PRIVACY.md` on `main`; after a merge that file describes the Python app                                         |

## Semantic conflicts worth deciding before any merge

1. **Catalogue vs downloads.** Upstream plays only what it has downloaded; V3 plays what Audius
   streams. A track id from one is not playable in the other. A merged app needs a single answer to
   "where does audio come from", or the player needs two sources behind one interface.
2. **Identity.** Upstream keys everything to Clerk + Mongo; V3 keys likes and playlists to Clerk +
   Postgres, and friends to an unauthenticated JSON store. Two account systems cannot both be the
   source of truth.
3. **Naming.** V3's rule ("no kebab-case anywhere") is violated by most of upstream's `web/src`.
   Choose the rule for the merged repo before copying files.
4. **Doorway.** Next's App Router owns routing and server rendering; the Vite SPA owns its own
   router. Only one of them can be the entry point.
5. **Fonts/assets.** Both ship a logo and theme tokens under different paths; the merge keeps both.

## Three workable strategies

1. **Adopt V3 as the app, port features as PRs (recommended).**
   Keep this repository as the product. Treat upstream as a feature backlog: downloads/offline,
   recommendation engine, Wrapped, Web Audio EQ, PWA + APK, Socket.IO. Never merge histories; copy
   individual modules and rewrite them for the Next tree. Zero conflicts, and the deploy pipeline
   keeps working.
2. **Keep upstream as `legacy/` for reference.**
   `git subtree add --prefix legacy upstream main --squash`. Nothing conflicts because the paths
   move, and the old app stays readable without pretending it still builds. Add `legacy/` to the
   pnpm workspace ignore list and to Biome's ignores.
3. **A real merge, on a dedicated branch, with renames first.**
   Rename on one side before merging (`web/` → `legacy-web/`, `api/` → `legacy-api/`,
   `docs/` → `legacy-docs/`) so Git has nothing to add/add, then resolve `README.md` and
   `AGENTS.md` by hand. Still leaves two apps in one repo; only worth it if both must run.

If a merge is attempted, do it on a branch, run `pnpm lint && pnpm typecheck && pnpm build`, and
check that `apps/web` still builds with the extra lockfile and the `web/` directory present.

## What is worth porting first

Offline downloads (as a service-worker cache, not yt-dlp), Media Session (already done here),
Web Audio EQ and crossfade, Wrapped/statistics, the recommendation engine, PWA manifest and OG
share cards, and Socket.IO in place of polling for chat. Each is an independent PR against this
tree; none needs the upstream application alongside it.
