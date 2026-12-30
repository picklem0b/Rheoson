# AGENTS.md — Rheoson (Android)

Rules for every agent working in this repo. Read this before touching code.
For any UI or visual work, also read [DESIGN.md](DESIGN.md).

## 0. App overview

Rheoson is a native Android YouTube Music client written in Kotlin and Jetpack
Compose (`com.rheoson.app`, version `3.5.48` / code `72`). Alongside YouTube
Music browsing and streaming, it includes offline downloads, local device audio,
Spotify imports/Canvas, Last.fm scrobbling and stats, podcasts, Listen Together
(`jam`), Discord Rich Presence, Google Cast, Android Auto, Glance home-screen
widgets, and a C++/Oboe audiophile audio pipeline (parametric EQ, AutoEQ,
Automix transitions, lossless addons, and Bit-Perfect USB DAC output).

### Modules and build

- **`:app`** — main Android application (`compileSdk 37`, default `minSdk 29` or
  `-PminSdk=24`, `targetSdk 35`, JVM 17). Build types: `debug`, `release`
  (R8 + resource shrinking), `rawRelease` (release-signed without shrinking).
- **`:audio:decent-usb-audio-driver`** — C++/CMake USB audio driver library
  (`com.decent.usbaudio`) used for bit-perfect USB DAC exclusive output.

### Tech stack

- **UI:** Jetpack Compose + Material 3, Liquid Glass (`kyant-backdrop`,
  `kyant-shapes`, `fletchmckee-liquid`), Navigation Compose, Coil Compose,
  Glance (`glance-appwidget` / `glance-material3`). Compose icons come from
  `ui/icons/RheosonIcons.kt` (`AppIcons`): a fixed registry of the icons the app
  uses, backed by Material Icons, Lucide (`io.github.crazy-unicooorn:lucide-icons-compose`)
  and Phosphor (`com.adamglin:phosphor-icon`, Bold weight). Settings >
  Appearance > Icon Swap changes the provider for every icon; it does not
  change the registry or single icons. Add new icons to all three mappings in
  `RheosonIcons.kt` so they work with every provider.
- **DI, async & storage:** Hilt + KSP, Kotlin Coroutines,
  `kotlinx.serialization` (JSON & Protobuf), Retrofit + OkHttp, Jsoup, Room
  (`AppDatabase` v15), DataStore Preferences.
- **Stream resolution:** NewPipe Extractor + local InnerTube API, with
  `innertubex` (`runtimeOnly`, Ktor OkHttp/CIO) invoked via reflection for
  playback resolution.
- **Playback & native audio:** Media3 ExoPlayer `1.2.1` (OkHttp, HLS, DASH) +
  Jellyfin `media3-ffmpeg-decoder:1.2.1+1`, `androidx.media:media:1.7.0`
  (`MediaBrowserServiceCompat` / `MediaSessionCompat`), Google Oboe `1.10.0`,
  and C++20 JNI (`app/src/main/cpp/`, 16 KB page-aligned) bundling `libsoxr`
  `0.1.3`, `DspProcessor`, `ParametricEq`, `DirectOutputStream`, and `automix/`.
- **Tests:** JUnit 4, Truth, MockK, Robolectric, `kotlinx-coroutines-test` under
  `app/src/test/java/com/rheoson/app/`.

### Architecture & package map (`app/src/main/java/com/rheoson/app/`)

- **Entry points & navigation:**
  - `RheosonApplication` (`@HiltAndroidApp`, `ImageLoaderFactory`, installs
    `Diagnostics`, locale wrapping, BotGuard/stream prewarm, background sync).
  - `MainShellActivity` in `MainActivity.kt` (targeted by `.MainActivity` and
    dynamic-icon `<activity-alias>` launcher entries; `MainActivity` class is a
    legacy alias) wraps `RheosonNavHost` (`ui/navigation/NavGraph.kt`, routes in
    `ui/navigation/Screen.kt`) inside the mini/full player overlay `PlayerHost`.
  - `MainShell` (`ui/shell/MainShell.kt`) hosts a 3-page `HorizontalPager`
    (`FEED` -> `FeedScreen`, `STATS` -> `HomeScreen`, `PLAYLISTS` ->
    `PlaylistScreen`) and a 4-item dock whose `SETTINGS` tab opens the pushed
    Settings screen; detail/search/auth screens push on top.
- **`data/`** — Room (`local/db/AppDatabase.kt`), DataStore prefs, repositories,
  and domain packages: `music/`, `ytmusic/`, `playlist/`, `spotify/`,
  `download/`, `localmusic/`, `lyrics/`, `canvas/`, `lossless/`, `addon/`,
  `autoeq/`, `generate/`, `discover/`, `genre/`, `newreleases/`, `podcast/`,
  `jam/`, `recommend/`, `search/`, `network/`, `repository/`, `backup/`, `update/`.
- **`playback/` & `app/src/main/cpp/`** — `MusicPlaybackService`
  (`MediaBrowserServiceCompat`, notification, Android Auto), `MusicPlayer` and
  companions (`MusicPlayerQueue`, `MusicPlayerCast`, `MusicPlayerAutomix`,
  `MusicPlayerUsb`, `MusicPlayerSession`), `resolve/`, `ChunkedRangeDataSource`,
  `NativeAudioEngine`, `UsbBitPerfectOutput` / `ExclusiveUsbOutput`,
  `FfmpegCompat`, `automix/`, `eq/`, `cast/`, `haptics/`, `usb/`,
  `AndroidAutoMediaLibrary`, `OriginOsMusicCard`.
- **`ui/`** — Compose screens/components by feature (`feed/`, `home/`,
  `playlist/`, `player/`, `search/`, `settings/`, `shell/`, `theme/`, `common/`,
  plus detail, import, auth, discover, genres, podcast, jam).
- **`di/`** (`AppModule`, `DatabaseModule`, `DataStoreModule`, `NetworkModule`),
  **`presence/`** (`DiscordPresenceManager`), **`widget/`** (Glance widgets +
  `widget/wave/`), **`diagnostics/`** (`Diagnostics`, `CrashRecorder`,
  `TombstoneSummary`, `AppLog`).

## 1. First, classify the prompt

Decide what kind of request it is and answer in that shape. Do not mix them.

| Prompt type | What you deliver |
|---|---|
| **Bug / crash / log** ("X fails", a diagnostics file, a stack trace) | Root cause from evidence, then the smallest correct fix. Never fix a guess as if it were proven. |
| **Feature** ("add X", "make it like Y") | The behaviour asked for, in the existing patterns, nothing extra. |
| **Refactor / cleanup** ("remove spaghetti") | Same behaviour, less code. Behaviour changes are bugs here. |
| **Design / UI** | Follow [DESIGN.md](DESIGN.md). |
| **Question** ("why", "is it like X") | An answer. No code changes unless asked. |
| **Compare with another app** (SimpMusic, Metrolist, InnerTubeX) | Read their real source first, then cite what you read. Never answer from memory. |

If the user says "don't build", do not run Gradle. Verify by reading the code.

## 2. How to change code

- **Fewest lines that fully fix it.** Aim for a net-negative diff. A fix that adds
  a second code path next to the broken one is not a fix.
- **Rewrite, don't patch.** When a function is wrong or tangled, write it fresh
  and correct instead of stacking `if`s on top. Read the whole function first,
  then replace it in one piece.
- **Delete bad code when you touch it:** dead branches, unused params/imports,
  duplicated blocks, copy-pasted handlers, settings nobody needs, stale comments.
  If two call sites do the same thing, make one helper and call it twice.
- **No behaviour change by accident.** In a cleanup, every path must do exactly what
  it did before (same retries, same logs, same order).
- **Comment the *why*, never the *what*.** A good comment names the failure it
  prevents ("blind upsert wiped likes made meanwhile"). Delete comments that no
  longer match the code.
- **Fix the class of bug, not the instance.** If one call site was wrong, grep
  for every sibling with the same shape and fix them together.
- **No speculative features, flags or toggles.** If a setting only exists to turn
  a bug off, remove the setting and fix the bug.

## 3. Verify before you claim

- Read the code path end to end (caller → callee → storage) before changing it.
- After an edit, re-read the changed region. Check imports, types, call sites,
  and that every caller of a changed signature was updated (`grep` for it).
- State plainly what was **not** verified (not built, not run on a device, not
  proven from a log).

## 4. Repo facts that bite

- **APK updates need one signature.** CI signs the debug APK with the stable
  keystore from the `RHEOSON_KEYSTORE_*` secrets (passed as `DEBUG_KEYSTORE_*`).
  Without those variables Gradle uses a fresh runner debug key, so every build
  gets a new signature and Android refuses to install it as an update. Builds
  before 3.5.42 used random debug keys, so those installs need one uninstall.
- **Line endings are mixed (CRLF and LF).** Preserve each file's existing
  endings. Scripts that read and rewrite files must not convert them — a
  one-line edit must not show up as a whole-file diff. Check with `git diff --stat`.
- **minSdk 29**, plus a legacy build at `-PminSdk=24` (Android 7–9). Every API above
  24 needs a `Build.VERSION.SDK_INT` guard or an AndroidX compat call.
  `Notification.Builder.setColorized` (26) has crashed Android 7 before.
- **Native libs must be 16 KB-aligned.** `libffmpegJNI.so` (media3-ffmpeg-decoder
  1.2.1+1) is not, so FFmpeg is gated by `FfmpegCompat.isUsable`.
- **InnerTubeX is called by reflection** (`InnerTubeXStreamExtractor`) because its
  Kotlin metadata is newer than the app's. Implement its interfaces with
  `java.lang.reflect.Proxy`, keep argument masks in sync with the library version.
- **YouTube stream rules** (from InnerTubeX's client catalog):
  - Fetch googlevideo in bounded ranges of ≤ 512 KB (`ChunkedRangeDataSource`,
    downloads use `YOUTUBE_RANGE_BYTES`). Open-ended ranges get a 403 mid-song.
  - Send the minting client's User-Agent with its URL.
  - IOS-family audio URLs need an iOS GVS token we can't mint — never use them for audio.
  - Age-restricted songs only resolve on signed-in WEB_REMIX/TVHTML5 with ciphers
    deciphered via the faraday player-config registry
    (`raw.githubusercontent.com/MetrolistGroup/faraday/...`; other URLs are rejected).
- **InnerTube 400s:** never mutate the shared `webConfig` on a request failure;
  retry the single request with a clean context. `hl`/`gl` must be normalized ASCII
  (Android returns legacy codes like `in`, `iw`).
- **Coroutines:** never swallow a `CancellationException` that isn't your own job's
  (`currentCoroutineContext().ensureActive()` before deciding). A blind
  `catch (e: CancellationException) { throw e }` around a shared request kills
  retries silently.
- **Shared state writes are compare-and-swap.** Playlist tracks use
  `replaceTracksForSync(..., expectedTracks)` / `updateTracksIfUnchanged`; never
  `upsert` a snapshot you read seconds ago.
- **ViewModel scope dies with the screen.** Work that must finish after the
  screen pops (delete, save) runs under `NonCancellable` or the app scope.
- **`MutableSharedFlow()` without a buffer drops `tryEmit`.** Use `emit` from a
  coroutine.
- Startup collectors that never complete (`flow.collect {}`) block everything after
  them in the same coroutine. Launch them separately.

## 5. Diagnostics

Product analytics uses PostHog (`com.posthog:posthog-android`). The build reads `POSTHOG_PROJECT_TOKEN` (or `POSTHOG_API_KEY`) and optional `POSTHOG_HOST` (default `https://us.i.posthog.com`) from the environment, Gradle properties, `local.properties`, `apps/android/.env` or `apps/android/app/.env`. Every build falls back to the public project token when no secret is supplied, so debug and release both report. Account identity follows the persisted Last.fm session through a hashed distinct id. Session replay (text unmasked, Logcat and push-open capture on, network bodies/headers off), element/rage/dead-click autocapture, deep links, lifecycle events, surveys, feature flags, exception autocapture, native crashes and low-memory kills are on. Screen events come from `NavGraph` and `MainShell` (`captureScreenViews` is off so the single Activity is not counted twice). Structured events cover auth, onboarding, search, playback, likes, playlists, downloads, imports, settings and backups. The GitHub Android workflow passes `POSTHOG_PROJECT_TOKEN`, `POSTHOG_HOST` and `SENTRY_DSN` from repository secrets/vars when present. Crash reporting uses `SENTRY_DSN`. Both switches live in Settings > About and default to on. The plain-English event catalogue is in `docs/ANALYTICS.md`.

User reports come as `rheoson-diagnostics-*.txt`. Extract with `strings`.
Native-crash tombstones are decoded by `diagnostics/TombstoneSummary.kt`;
`RheosonTraffic`/`RheosonStream` lines show every network call and its status.
Find the evidence in the log before writing a fix, and quote it in the summary.

## 6. Reporting back

Lead with what changed and why, tied to the evidence. Then what is still
unverified or out of scope. No filler, no restating the request.
