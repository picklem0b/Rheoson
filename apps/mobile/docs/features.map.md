# 05 — Feature Map and Port Scope

Complete feature inventory of the Android app, with priority and RN plan.
The Android app is a **standalone YouTube Music client** with local playback,
downloads, imports, lyrics, stats, Wrapped and optional third-party
connections. It has no Rheoson account server; guest use is first-class.

**Priority rule for RN:** UI and core music experience first. The "hard
things" (native engine, DSP, USB, Cast, Android Auto, Wear, widgets, Discord)
are deferred. Do not show settings for deferred features.

---

## 1. Data sources in Android (what the RN app needs)

| Data | Android source | RN plan |
|------|----------------|---------|
| YouTube Music catalog, streams, home shelves, search, artist/album/playlist details, podcasts | InnerTube API (WEB_REMIX/TVHTML5/IOS clients) via local code + InnerTubeX runtime; NewPipe extractor; stream rules (chunked ≤512 KB ranges, client UA, no IOS audio URLs, age-restricted via WEB_REMIX/TVHTML5) | **Open decision.** Options: (a) call the Rheoson FastAPI backend (`apps/api`) which already resolves/search/proxies; (b) use a JS InnerTube library; (c) bridge to native modules from the Android app. Recommendation: use/extend the existing Rheoson API for legal/proxy/stream URL resolution + a typed client in RN. Verify the API's coverage vs Android features. |
| Lyrics | Multiple providers: Rheoson Originals, lrc.red, Apple Music, BetterLyrics, QQ Karaoke, Kugou, Bini, LRCLIB, LyricsPlus, Unison, YouTube Captions/Music, Megalobiz, Spotify, Genius, YouLyPlus, NetEase; synced word/line/plain | Start with 2–3 providers (Rheoson API + LRCLIB + YouTube Music captions if possible), word-sync when available; provider abstraction same as Android `data/lyrics` (22 files). |
| Artwork | YouTube thumbnails upscaled + high-res resolution (Spotify/Apple/Tidal/Deezer), palette extraction | `expo-image`; resolve high-res through API; blurhash placeholder; palette from artwork (JS `react-native-image-colors` or compute on API; verify SDK 58). |
| Auth / identity | None for core. Last.fm credentials (API key/secret/username) for scrobbling; YouTube Music cookies/connection; Spotify OAuth/token | Local profile/guest; optional Last.fm + YouTube/Spotify connections (P1/P2). No password login. |
| User library | Room DB (version 15) + DataStore + JSON sidecars in app storage | `expo-sqlite` for relational library (tracks, playlists, history, downloads, cache metadata) + MMKV for settings/UI flags. |
| Feed/Home | YouTube Music home + local recommendation logic (`FeedRepository`, `HomeRepository`, `MusicRecommendationSession`, 40+ feeds) | API + local recs; cache shelves with TanStack Query; offline last feed. |
| Stats | Local Room tables + `LocalStatsRepository`, `ExtraStatsRepository` (Last.fm/ListenBrainz history) | SQLite aggregates; same charts. |
| Scrobbling | Last.fm, ListenBrainz, Libre.fm (8 files) | Optional; HTTP from JS; secure credential storage. |
| Imports | YouTube Music playlists, Spotify playlist imports (API), CSV/external URL importer | P2; start with CSV/JSON and manual link import if API supports. |
| Downloads / offline | yt-dlp? No — Android native `TrackDownloadManager` (16 files) with resumable `.part` staging, download service/notification, foreground service | `expo-file-system` download resumable; background task P1/P2; store offline metadata in SQLite; store encrypted? no. |
| Local music | MediaStore/local files + Room (`localmusic`) | `expo-media-library` (SAF) + expo-audio; import to app library; P1/P2. |
| Jam | Realtime rooms (`data/jam`, WebSocket?) | P2; use Rheoson API jam endpoints if present. |
| Wrapped | Local stats + artwork palettes + soundtrack files | P1; compute from local stats; share card via view-shot. |
| Backup | JSON export/restore of settings/likes/history/playlists | `expo-document-picker` + `expo-file-system`; same JSON schema where possible. |
| Recognition | Audio record → fingerprint/service (7 files) | P2; needs backend; defer. |
| AutoEq | Local catalog + PEQ profiles | Visual only / defer (no DSP). |
| Addons/modules | HTTP addon modules (6 files) | P3. |
| Companion | Desktop remote pairing (3 files) | P3. |
| Updates | Self-update APK check | RN: EAS Update / store (P3 for self-hosted check). |

**Streaming legality / policy:** The Android project resolves YouTube streams
directly. For RN, prefer the Rheoson API to centralize stream resolution,
token/cipher handling and range rules. Do not reimplement InnerTube in JS
without checking with the project owner.

---

## 2. Feature inventory by domain

### 2.1 Playback (core)

| Feature | Android behavior | RN priority | RN plan |
|---------|------------------|-------------|---------|
| Play track / queue | Queue with current index, history, persistent queue across restarts; shuffle/repeat (off/all/one) | **P0** | Queue store + audio adapter; persist queue in SQLite/MMKV |
| Background audio + lock-screen controls + notification | Media3 service, MediaSession, Bluetooth/headset controls, audio focus | **P0** | `expo-audio` background playback + lock-screen controls (verify SDK 58); configure audio mode; `expo-task-manager` if needed |
| Mini player + full player | See `02`/`03` | **P0** | PlayerLayer root overlay |
| Seek / scrub / time toggle | Default/wavy/waveform seek bars, elapsed/total ↔ −remaining pill | **P0** | SeekBar + time label |
| Lyrics | 4 styles (Wave/Flow/Halo/Old), word/line sync, romanized/translated, offset, size, alignment, tap-to-seek, mini lyrics | **P0** (synced+plain) / P1 (all styles) | Skia lyric renderer + provider API |
| Like / unlike | Local liked + YouTube like when connected; animated like | **P0** | Library store + animation |
| Add to playlist / create playlist | Dialog with search/duplicates | **P0** | Sheet |
| Queue management | Drag reorder, swipe remove/undo, clear, lock | **P0** | QueuePanel |
| Autoplay similar songs / infinite radio | Autoplay toggle, radio from track/artist/genre | **P1** | API recommendations + queue append |
| Sleep timer | Presets + draggable overlay countdown | **P1** | Timer in player store; fade-out |
| Speed / pitch | Playback speed + pitch sliders | **P1** | Only if expo-audio supports (verify); else speed only, hide pitch |
| Crossfade / Automix | Native crossfade/automix DSP with blend telemetry | **P2/P3** | Optional simple crossfade if expo-audio supports; otherwise defer; hide settings |
| Audio quality selection | Wi-Fi/mobile/download quality: Atmos/Hi-Res FLAC/CD/320/96; hi-res start mode | **P1** | API stream quality params; settings store |
| Gapless / stop on recents / pause on zero volume / persistent shuffle | Settings toggles | **P1** | Implement what the audio stack allows; hide unsupported |
| Volume (app) | Independent app volume slider | **P2** | `player.volume` in expo-audio (simpler) |
| EQ / AutoEq / DSP / bass / mono / preamp / normalize | Native C++/Oboe engine (excluded) | **P3** | Not ported; hide controls |
| USB exclusive / bit-perfect / DSD / DAC volume / buffer / direct output | Native USB driver (excluded) | **P3** | Not ported; hide controls |
| Music haptics (bass/beat/whole-song) | Hardware haptic generator via audio analysis | **P3** | Defer; expo-haptics cannot do continuous audio haptics safely |
| Cast / Android Auto / Wear OS | Native integrations | **P3** | Defer |
| Sync playback (synced video / Canvas) | Video overlay / Canvas loops | **P2/P3** | Optional `expo-video` later; Canvas loop maybe via expo-video; defer first |
| Audio controls sheet | Volume, speed, pitch, EQ entries, haptics controls | **P1** | Trim to available features |
| Signal path dialog | Pipeline diagnostics | **P3** | Skip |
| Track context menu / details | Start mix, quick actions, metadata, stats, download, share | **P0** | Sheet |

### 2.2 Library

| Feature | Android | RN priority | RN plan |
|---------|---------|-------------|---------|
| Liked Songs | Auto-saved / synced liked | **P0** | SQLite table + query |
| User playlists | CRUD, add/remove/reorder, pin, cover collage, export | **P0** | SQLite + FlashList + drag reorder |
| Playlist filtering/sorting/search | Filters (All/Liked/Generated/YTMUSIC/Spotify/Imported/Pinned), 4 sorts, search | **P0** | Library tab |
| Library home | Hero cards, grid/list toggle, create | **P0** | Library tab |
| Local music hub | Device audio import, tabs, grid, selection, batch playlists | **P1/P2** | `expo-media-library` + SQLite; permissions flow |
| Downloads | Queue/downloading/finished, quality, retry/cancel, offline playback, background downloads | **P1** | `expo-file-system` + resumable downloads + background task; store metadata in SQLite |
| Auto-save liked / download lyrics / auto-download | Settings toggles | **P1** | Implement with download manager |
| Excluded songs | Hide from recommendations | **P2** | Settings list + filter |
| Home sections customization | Reorder/hide shelves and chips | **P1** | Settings screen + persisted order |
| Playlist imports | YouTube/Spotify/external/CSV | **P2** | API/back-end support; start with URL + CSV |
| Backup / restore | Export/import JSON | **P1** | Document picker + file system |
| History | Listening history + CSV export | **P1** | SQLite; export CSV |
| Caching/Storage | Cache breakdown, clear caches | **P1** | Cache manager screen (artwork, audio, lyrics, temp) |

### 2.3 Discovery

| Feature | Android | RN priority | RN plan |
|---------|---------|-------------|---------|
| Feed | Greeting, infinite radio, quick tiles, taste strip, chips, spotlight, shelves, community playlists, podcasts | **P0** (core feed) / **P1** (extras) | Feed API + FlashList; extras as available |
| Search | Suggestions, recent, filters, top result, sections | **P0** | Search API + persisted recent |
| Discover | Editorial cards | **P1** | API |
| Genres | Bar list by period + detail sheet | **P1** | Stats API/local aggregates |
| Moods | Mosaic + category | **P1** | API |
| New Releases | New release albums | **P1** | API + notifications (P2) |
| Podcasts | Shelf + shows + episodes | **P1** | API; play via player |
| Infinite radio / autoplay | Queue from track/artist/genre | **P1** | API |
| Taste profile / recommendations | On-device + server recommendations, community shelves | **P1/P2** | API + local signals |
| Wrapped | 10-slide story + share | **P1** | Local stats + Skia |
| Listening stats | Charts + history | **P1** | SQLite aggregates |
| Music recognition | Mic capture → recognition | **P2** | Needs backend; defer |
| Lyrics providers | 17 providers | **P0** (2–3 good ones) / P1 more | Provider chain |

### 2.4 Social / connections

| Feature | Android | RN priority | RN plan |
|---------|---------|-------------|---------|
| YouTube Music connect + sync (playlists, history, channels) | Cookie login, sync workers | **P1/P2** | WebView auth session + API; sync via backend |
| Spotify connect / imports / Liked sync / Canvas | OAuth or token, imports | **P2** | Backend OAuth |
| Last.fm / ListenBrainz / Libre.fm scrobbling | Credentials + scrobble queue | **P1/P2** | HTTP + secure storage |
| Jam (Listen Together) | Realtime rooms, chat, queue | **P2** | Realtime API |
| Discord Rich Presence | Native IPC | **P3** | Skip |
| Community playlists | Community shelf + preview | **P2** | API |
| Support / donations prompt | Local card + links | **P2** | Optional |
| Share (lyric cards, Wrapped, playlists) | Image/card export | **P1** | `react-native-view-shot` + `expo-sharing` |

### 2.5 Appearance / system

| Feature | Android | RN priority | RN plan |
|---------|---------|-------------|---------|
| Theme modes, AMOLED, accent modes, signature theme, artwork/dynamic color | Full theme engine | **P0** | ThemeProvider + tokens |
| Liquid glass | Custom native glass | **P1** | `expo-glass-effect` iOS + blur fallback |
| App font on/off, bold font | Figtree variable / system | **P0** | Font loading + weights |
| App icons | Dynamic icon aliases | **P2** | expo-alternate-icons? (verify) or defer |
| Language | 37 value-* locales, in-app language | **P1** | expo-localization + i18n; start en, add locales |
| Now Playing background styles/designs/seekbar styles | 5 + 5 + 3 variants | **P1** | Fluid via Skia, static blur; keep 2–3 design variants first |
| Navigation styles | Floating dock, liquid nav, MD3 bar; collapsing chrome | **P1** | Custom tab bar variants |
| Haptics toggle | Global gate | **P0** | Haptics helper |
| Home-screen widgets | Glance widgets (5+) | **P3** | Defer (iOS WidgetKit/Android Glance need native modules) |
| Notifications | New release alerts, download notifications, playback | **P1** | expo-notifications (downloads) |
| Update checker | APK self-update | **P3** | EAS Update / store; skip dialog |
| Diagnostics | Crash recorder, logs, Sentry | **P2** | Sentry RN + in-app log ring buffer |
| Provider modules (HTTP addons) | Plugin modules | **P3** | Skip |
| Companion (desktop remote) | Pair + control | **P3** | Skip |
| Android Auto / Cast / Wear OS | Native | **P3** | Skip |
| Backup/restore | JSON | **P1** | Implement |

---

## 3. What NOT to port (initially) — explicit list

These are the "hard things". Do not build them in the first app. Hide or omit
their settings (never show dead controls).

1. C++/Oboe audio engine, DSP processor, parametric EQ, AutoEQ engine,
   Studio Clarity, loudness normalization, mono/bass/pre-amp effects.
2. USB exclusive / bit-perfect output, USB DAC driver, DSD modes, USB
   buffer/volume dialogs, internal direct/Qualcomm direct.
3. Android Auto, Wear OS app/tiles, Google Cast, media router.
4. Glance widgets, dynamic launcher icons (can revisit with native modules).
5. Discord Rich Presence.
6. Synced video / Canvas rendering and downloads (revisit with `expo-video`).
7. Automix / crossfade DSP (revisit simple crossfade if audio lib supports).
8. Music haptics (audio-reactive haptics).
9. Signal path diagnostics, companion/desktop remote, provider modules,
   support prompt, self-hosted APK updater, Jam (P2 at best), music
   recognition (needs backend).
10. Native Last.fm/URL imports that depend on Android-only pieces.

Everything else in §2 is in scope, ordered by priority.

---

## 4. Open decisions (for the project owner)

1. **Catalog/stream backend:** use/extend `apps/api` (FastAPI) vs a JS
   InnerTube client vs bridge native. This decides search, feed, stream
   URLs, downloads, podcasts. Recommendation: typed client against
   `apps/api`, extended where needed.
2. **Auth:** keep Android's account-free model (guest + connections) or add
   Rheoson accounts (Clerk) for cross-device sync? Default: mirror Android
   (guest first), accounts later.
3. **Audio module:** `expo-audio` must be verified for background playback,
   lock-screen controls, queue, seek, quality streams (HLS/DASH?), and
   crossfade. If it cannot do a needed core capability, evaluate a custom
   native module (`react-native-track-player` or a new-expo module) — but
   P0 list is: play/pause/seek/queue/background/lock screen.
4. **Monorepo placement:** `apps/mobile` Expo app; API in `apps/api`; keep
   the Android app as reference.
5. **Design language:** iOS-first system chrome with tokens shared across
   platforms (recommended), vs separate iOS/Android skins. This doc assumes
   one shared design system with platform adaptations (SF Symbols, native
   nav, dynamic color on Android).
6. **State sync:** whether settings/sync use the Rheoson backend
   (`preferences.py`, backup endpoints) or stay local. Android is local;
   start local with the same JSON backup format.

---

## 5. Feature parity tracker (how to mark work)

For every feature in §2, keep a row in the repo docs or issue tracker:

```
| Feature | Priority | Platform (iOS/Android/both) | Status | Notes |
```

Suggested statuses: `todo` → `wip` → `done` → `verified on iOS` /
`verified on Android`. A feature is done only when:

- UI matches `01`–`04` (design + motion + components);
- works in both themes and AMOLED;
- has loading / empty / error / offline states;
- handles reduced motion and haptics settings;
- passes the performance checklist (`06`);
- has a unit test for its pure logic (time formatting, queue math,
  motion values, schema) and a manual device check.
