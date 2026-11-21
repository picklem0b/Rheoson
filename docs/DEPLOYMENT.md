# Deployment and CI/CD

## Hosting

The web app deploys to Vercel. `apps/api` is optional and can run anywhere that serves Hono
(its Vercel adapter lives in `apps/api/api/index.ts`); the web app does not depend on it.

Audio never goes through the host: `/stream/:provider/:id` returns a `307` to the provider.

## First deployment

1. Create the Vercel project from this repository, root directory `apps/web`.
2. Add a Postgres database (Neon works well with the serverless driver) and copy its URL.
3. Set the environment variables for Production and Preview:

   | Variable                            | Value                                     |
   | ----------------------------------- | ----------------------------------------- |
   | `DATABASE_URL`                      | Postgres connection string                |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key                     |
   | `CLERK_SECRET_KEY`                  | Clerk secret key                          |
   | `CLERK_WEBHOOK_SIGNING_SECRET`      | the svix secret for `/api/webhooks/clerk` |
   | `NEXT_PUBLIC_POSTHOG_KEY`           | PostHog project key (optional)            |
   | `NEXT_PUBLIC_POSTHOG_HOST`          | e.g. `https://eu.i.posthog.com`           |
   | `AUDIUS_API_KEY`                    | optional, higher rate limits              |

4. Apply the schema: `DATABASE_URL=… pnpm --filter @music/db exec drizzle-kit migrate`.
5. In Clerk, add the production origin, enable the sign-in methods (email code, Google, GitHub,
   Apple) and point a webhook at `https://<domain>/api/webhooks/clerk` for `user.created`,
   `user.updated` and `user.deleted`. Put its signing secret in `CLERK_WEBHOOK_SIGNING_SECRET`.
6. Add GitHub repository secrets:

   | Secret                               | Used by            |
   | ------------------------------------ | ------------------ |
   | `VERCEL_TOKEN`                       | both deploy jobs   |
   | `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | from `vercel link` |
   | `DATABASE_URL`                       | the migration job  |

7. Enable the `production` and `preview` GitHub environments so required reviewers and environment
   secrets can be attached.

Only the Next.js frontend deploys to Vercel (root directory `apps/web`). `apps/api` is optional and
not part of the pipeline.

## Pipelines

### `.github/workflows/ci.yml`

Runs on every pull request and on pushes to `main` and `dev`:

1. `pnpm install --frozen-lockfile`
2. `pnpm lint` (Biome: lint + format)
3. `pnpm typecheck` (every workspace)
4. `pnpm --filter @music/db generate` then `git diff --exit-code` — a schema edit without its
   migration fails here
5. `pnpm --filter @music/web build`

### `.github/workflows/deploy.yml`

- **Pull request to `main`** → `preview` job: `vercel pull`/`build`/`deploy`, then comments the URL
  on the PR. Preview uses preview-scoped env vars, so it never touches production data.
- **Push to `main` or manual dispatch** → `migrate` runs `drizzle-kit migrate` against
  `DATABASE_URL`, then `production` deploys with `--prod`. The build waits for the migration, so
  code never runs against a schema it does not expect.

`concurrency` cancels superseded runs per ref, so a fast second push does not race the first
deployment.

## Rollback

- **Code**: promote the previous Vercel deployment in the dashboard, or re-run the workflow on the
  previous commit.
- **Schema**: migrations are additive by convention. If one must be reverted, write a new forward
  migration; do not edit an applied file.

## Local production check

```bash
pnpm --filter @music/web build
pnpm --filter @music/web start
```

A production build and `next dev` must not share `.next`: stop the dev server before building, or
Turbopack's cache corrupts and API routes start returning 500.

## Health

- `GET /api/search?q=…` exercises the catalogue end to end.
- `GET /api/sync/library` answers `401` when signed out and `503` with no database — both are
  expected states, not outages.
- PostHog receives `page_view` when its key is configured; absence of events is the first sign the
  key is missing in that environment.
