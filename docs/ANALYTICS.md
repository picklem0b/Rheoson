# Analytics — what Rheoson sends to PostHog

Rheoson sends product analytics to PostHog so the team can see which features
people use and what fails. The switch is **Settings > About > Usage analytics**
(on by default). Turning it off stops all PostHog events until it is turned on
again. Crash reports use a separate switch (**Crash reporting**) and go to
Sentry, not PostHog.

Every event carries these shared fields:

- `app_version` and `app_build` — the app version and build number.
- `screen` — the screen that was open when the event happened.
- Account fields from the app's settings: YouTube connected/account/channel,
  Last.fm connected/username, guest mode and account type.
- Device fields: Android version, SDK level, device model and locale.
- Settings snapshot: streaming and download quality, lossless, bit-perfect,
  lyrics provider, recommendation source, podcasts, canvas, autoplay, crossfade,
  download folder layout and Home chip strip visibility.

## What PostHog records automatically

- **App lifecycle** — opened, moved to the foreground, moved to the background.
- **Screen views** — `home_feed`, `home_stats`, `playlists`, `settings` for the
  main tabs and the route name for every pushed screen (search, downloads,
  artist, album, playlist, settings pages and so on).
- **Element interactions** — taps on buttons and controls, rage clicks (many
  quick taps in the same spot) and dead clicks (a tap that does nothing).
- **Session replay** — a recording-like replay of what happened on screen. Text
  is not masked. Network request bodies and headers are not captured. Logcat
  lines and push-notification opens are included.
- **Errors** — uncaught exceptions, native crashes and low-memory kills.
- **Surveys and feature flags** — PostHog can show surveys and switch flags
  without an app update.

## Events

### Music playback

| Event | What it means |
| --- | --- |
| `track_played` | A track or podcast episode started playing. Fields: source, media type, offline, lossless, title, artist, album. |
| `track_listened` | A track or episode stopped, changed or finished. Fields: completed, skipped, played ratio, media type, source, title, artist. |
| `playback_started` | Playback changed from paused to playing. |
| `playback_paused` | Playback changed from playing to paused. |
| `playback_seeked` | The user moved the seek bar. Fields: target, start and duration in milliseconds. |
| `playback_error` | Playback failed. Fields: error code, HTTP status, local file flag, position, media type, source. |
| `shuffle_changed` | Shuffle was turned on or off. |
| `repeat_mode_changed` | Repeat changed to off, all or one. |
| `playback_speed_changed` | Playback speed changed. |
| `sleep_timer_set` | A sleep timer was set (0 means cleared). |
| `track_liked` | A track was liked. |
| `track_unliked` | A track was unliked. |

### Downloads

| Event | What it means |
| --- | --- |
| `download_started` | A track download was queued. |
| `download_completed` | A track download finished. Fields: format, lossless. |
| `download_failed` | A track download failed. Fields: error type. |
| `download_cancelled` | The user cancelled a download. |
| `playlist_download_started` | A whole playlist was queued for download. Fields: queued and skipped counts. |
| `playlist_download_cancelled` | Playlist downloads were cancelled. Fields: cancelled count. |

### Playlists and imports

| Event | What it means |
| --- | --- |
| `playlist_created` | A playlist was created (custom or offline). |
| `playlist_renamed` | A playlist was renamed. |
| `playlist_deleted` | A playlist was deleted (single or bulk). |
| `playlist_exported` | A playlist was saved or shared as a file. Fields: format, action, track count. |
| `playlist_export_failed` | A playlist export failed. |
| `playlist_import_started` | A playlist import started (YouTube or external file). |
| `playlist_import_succeeded` | A playlist import finished. |
| `playlist_import_failed` | A playlist import failed. |

### Search

| Event | What it means |
| --- | --- |
| `search` | The user started a search. Fields: tab, query text, query length, genre search flag. |
| `search_results` | Results came back. Fields: tab, query length, genre flag, result count. |
| `search_failed` | A search failed. |
| `search_result_opened` | A search result was opened. Fields: tab, offline playlist flag, has artist. |
| `search_tab_changed` | The search tab changed. Fields: from, to, has query. |
| `search_genre_selected` | A genre suggestion was selected. |

### Sign-in, YouTube and Spotify

| Event | What it means |
| --- | --- |
| `sign_in_started` | Last.fm sign-in opened. |
| `sign_in_attempted` | Last.fm sign-in was submitted. |
| `sign_in_succeeded` | Last.fm sign-in worked. |
| `sign_in_failed` | Last.fm sign-in failed. |
| `sign_in_cancelled` | Last.fm sign-in was cancelled. |
| `signed_out` | The user signed out of Last.fm. |
| `onboarding_guest_selected` | Guest mode was chosen during onboarding. |
| `onboarding_completed` | Onboarding finished. |
| `onboarding_failed` | Onboarding failed. |
| `guest_mode_exited` | The user left guest mode. |
| `guest_mode_exit_failed` | Leaving guest mode failed. |
| `youtube_connect_attempted` | The user tried to connect YouTube Music. |
| `youtube_connect_succeeded` | YouTube Music connected. |
| `youtube_connect_failed` | YouTube Music connection failed. |
| `youtube_disconnected` | YouTube Music was disconnected. |
| `spotify_connect_attempted` | The user tried to connect Spotify. |
| `spotify_connect_succeeded` | Spotify connected. |
| `spotify_connect_failed` | Spotify connection failed. |
| `spotify_disconnected` | Spotify was disconnected. |

### Settings, backup and cleanup

| Event | What it means |
| --- | --- |
| `setting_changed` | A setting or Home toggle changed. Fields: action. |
| `data_cleared` | The user cleared app data. |
| `backup_exported` | A backup was exported. Fields: size in KB. |
| `backup_export_failed` | Backup export failed. |
| `backup_restore_started` | A backup restore started. Fields: source. |
| `backup_restore_succeeded` | A backup restore finished. |
| `backup_restore_failed` | A backup restore failed. |

## How to read PostHog in plain words

- **Trends** show how often an event happens over time. For example, pick
  `track_played` to see how many tracks people start each day, or
  `search` to see how many searches happen.
- **Funnels** show where people drop off. For example,
  `sign_in_started` → `sign_in_succeeded` shows how many Last.fm sign-ins
  finish, and `playlist_import_started` → `playlist_import_succeeded` shows
  import success.
- **Retention** shows if people come back. Pick `track_played` or `app opened`
  to see returning users.
- **Paths** show what people do before and after an event.
- **Session replay** lets you watch a screen recording of a session to see
  what led to a crash or a confusing screen.
- **Errors** shows crashes and exceptions grouped by type, with the screen and
  device details.
- **Persons** shows one row per user or device, with the settings snapshot and
  account fields listed above.
- **Dashboards** are saved charts. A simple starter dashboard: daily active
  devices (`Application Opened`), plays per day (`track_played`), skips versus
  finishes (`track_listened` split by `completed`), downloads
  (`download_started` versus `download_completed`), search usage (`search` and
  `search_failed`) and crash-free sessions.
