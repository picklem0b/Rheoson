# Accounts and sync

## The rule

**Guests can do everything that does not need to survive this browser.** Accounts exist for the
data whose whole point is being somewhere else tomorrow.

| Guest can                                        | Guest is asked to sign in for       |
| ------------------------------------------------ | ----------------------------------- |
| play any track, queue, shuffle, repeat           | saving a track to the library       |
| search, browse Discover, open artists and albums | following an artist                 |
| edit every app setting on this device            | creating a playlist or a blend      |
| share a track, read lyrics                       | anything that writes to the account |

The gate is an alert dialog (`components/auth/AuthDialog.tsx`) with **Continue** and **Cancel**.
Cancel leaves the app exactly as it was: the save does not happen, nothing is queued, no half state.
Continue opens Clerk's sign-in modal.

## Pieces

| File                                      | Job                                                                                             |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `lib/authGate.ts`                         | Plain store: `configured`, `signedIn`, the open prompt. `requireAuth(action)` returns a boolean |
| `components/auth/AuthProvider.tsx`        | Renders `ClerkProvider` only when a publishable key exists                                      |
| `components/auth/ClerkBridge.tsx`         | The only Clerk consumer: publishes session state, starts sync, identifies analytics             |
| `components/auth/AuthDialog.tsx`          | The Continue/Cancel alert dialog                                                                |
| `components/auth/AccountSection.tsx`      | Profile tab block: sign in, identity, sign out                                                  |
| `app/login/page.tsx`, `app/join/page.tsx` | Hosted `<SignIn>` / `<SignUp>` pages for deep links and the redirect flow                       |
| `app/api/webhooks/clerk/route.ts`         | Signed Clerk webhook that mirrors users into Postgres                                           |
| `src/proxy.ts`                            | `clerkMiddleware()` when configured, a pass-through otherwise                                   |
| `lib/cloudSync.ts`                        | Pull, merge, adopt, then push debounced writes                                                  |

Without `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` the app is guest-only: middleware does nothing, the
dialog says sign-in is not configured, and every gate is a no-op that keeps working locally.
Without `CLERK_SECRET_KEY`, `auth()` is never called, so a clone with no keys still builds, runs and
serves.

## Sync protocol

On sign-in `startCloudSync()` starts one loop:

1. `GET /api/sync/library`, `/api/sync/follows`, `/api/sync/preferences`.
2. Merge: likes and follows are unioned by provider + id; playlists are unioned by id and their
   tracks merged; settings take the account's copy (a returning device should look the way it was
   left, not the way this fresh browser is configured).
3. Adopt the merged result locally.
4. `PUT` all three back, so the account now holds the union.
5. From then on, every change to any of the three stores pushes all three after a 900 ms debounce.

The first cycle is a push that hydrates first, so adopting the server copy never echoes back as a
write. All three reads must succeed before anything is adopted or written: merging only the
requests that answered and then pushing would replace the resource that did not load with this
device's stale copy. A failed attempt retries on the next change or when the browser comes back
online.

Signing out stops the loop and clears the saved songs, playlists and follows this browser pulled
from the account. A marker is written only after a successful first sync, so a guest's own library
is never deleted; settings stay, because they belong to this device.

### Routes

| Route                   | Methods      | Auth                                                |
| ----------------------- | ------------ | --------------------------------------------------- |
| `/api/sync/library`     | `GET`, `PUT` | Clerk session, 401 for guests, 503 with no database |
| `/api/sync/follows`     | `GET`, `PUT` | same                                                |
| `/api/sync/preferences` | `GET`, `PUT` | same                                                |

Every handler re-validates the body through `parseLibrary` / `parseFollows` / `parsePreferences`, so
a hand-crafted request cannot store a shape the client cannot read. Bodies are capped at 512 KB and
responses are `no-store`.

## Ownership and isolation

Every query is scoped by `userId` from the Clerk session — never by an id in the request body. Likes,
playlists, follows and preferences are deleted and rewritten per user on each sync, inside that
user's row set. A signed-in listener cannot read or write another account's data.

## What is still device-local

Recently played, listening stats, streaks, the queue and hidden tracks stay in localStorage. They
are high-frequency writes with little cross-device value; syncing them would cost more than it
gives.

## Sign-in methods

All of these are configured in the Clerk dashboard; the code just hosts the component.

1. **Email + six-digit code** — in Clerk, _User & Authentication → Email, phone, username_: enable
   email address, and under _Authentication strategies_ keep **Email verification code** on and
   **Password** off if you want code-only. The `<SignIn />` component then shows "email me a code"
   and a six-box code field automatically; no app code changes.
2. **Google, GitHub, Apple** — _SSO connections_: enable each provider and paste its OAuth client
   id/secret. Apple additionally needs the Services ID, team id, key id and `.p8` key. Enabled
   providers appear as buttons in the same component.
3. Add `https://<your-domain>` and `http://localhost:3000` to the instance's allowed origins and
   redirect URLs.

`app/login` and `app/join` exist for redirects and deep links (`ClerkProvider` is given
`signInUrl="/login"` and `signUpUrl="/join"`). The guest gate still opens the modal, which is the
same component.

## Clerk webhook

`POST /api/webhooks/clerk`, verified with svix using `CLERK_WEBHOOK_SIGNING_SECRET`:

| Event                          | Effect                                                            |
| ------------------------------ | ----------------------------------------------------------------- |
| `user.created`, `user.updated` | Upsert `users.id`, primary email, display name and avatar         |
| `user.deleted`                 | Delete the row; likes, playlists, follows and preferences cascade |

Setup: Clerk dashboard → _Webhooks_ → add endpoint `https://<origin>/api/webhooks/clerk` with those
three events, copy the signing secret into `CLERK_WEBHOOK_SIGNING_SECRET` on Vercel, then redeploy.
Unsigned or mis-signed requests get `400`; a database failure returns `500` so svix retries.

Without the webhook everything still works: a sync upserts the row by id with the default display
name. The webhook is what keeps the profile current and what deletes rows when an account is
deleted.

## Remaining work

- **Friends and blends** still live in a JSON file store (`lib/friends/store.ts`) and remain
  unauthenticated. They are the next piece to move behind Clerk.
- **Account deletion UI**; today the Clerk dashboard or the `user.deleted` webhook is the path.
- **Organisations / teams** are deliberately out of scope.
