# Privacy

Rheoson stores as little as it can and sends less.

## On this device (localStorage)

| Key                                          | Contents                                               |
| -------------------------------------------- | ------------------------------------------------------ |
| `rheoson-preferences`                        | App settings                                           |
| `rheoson-library`                            | Saved songs and playlists (also synced when signed in) |
| `rheoson-follows`                            | Artists followed (also synced when signed in)          |
| `rheoson-recents`, `rheoson-listening-plays` | Recently played and listening stats                    |
| `rheoson-queue`, `rheoson-volume`            | Playback state                                         |
| `rheoson-search-history`                     | Recent searches                                        |
| `rheoson-hidden-tracks`                      | Tracks you disabled                                    |
| `rheoson-profile`                            | Display name, handle, avatar colour                    |
| `rheoson-friend-id`                          | Anonymous id used by the friends feature               |
| `rheoson-theme`                              | The selected theme                                     |

Clearing site data removes all of it. The Privacy settings screen exports a backup and clears
search history; the Profile tab resets listening stats.

## On the server

When you sign in:

- **Clerk** holds your email, name and session.
- **Postgres** holds saved tracks, playlists, followed artists and app settings, keyed to your
  Clerk user id.
- **The friends store** holds friend messages and blends, keyed to an anonymous id this browser
  generated. It is not yet tied to your account.

Playback itself is streamed by the catalogue provider (Audius), which sees the request for a track
the same way any web player would.

## Analytics

Product events only, and only when the deployment sets `NEXT_PUBLIC_POSTHOG_KEY`: page path, track
played, track saved, the auth gate opening, and sign-in. No autocapture, no session replay, no
advertising, no email addresses. See [ANALYTICS.md](ANALYTICS.md).

## Not collected

No IP geolocation, no contacts, no device fingerprinting, no third-party ad or tracking scripts, no
sale or sharing of data.

## Removing your data

Signing out ends the session. Deleting the Clerk account deletes the Postgres rows that reference
it (every table cascades from `users`). Local data is removed by clearing site data; the app never
re-uploads a device's library unless you sign in again.

Questions and deletion requests: open an issue at
<https://github.com/picklem0b/Rheoson/issues>.
