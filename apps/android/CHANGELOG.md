# Changelog

## [3.5.0] - 2026-12-23

### ✨ Added

* First v3 release with the full Android app: YouTube Music streaming and downloads, local files, lyrics with sharing, stats and Wrapped, playlists, podcasts, Jam, Equalizer/DSP, USB audio, widgets, Android Auto and CarPlay-style controls.
* About shows the creator as Lethabo Khedama. Restored the root `NOTICE` and added `.mailmap` for the canonical name.

### ⚡ Performance

* Home/Stats no longer rebuilds rows while the tab is off screen, skips the redundant 30 s Room reload in local mode (Room changes stream in already), pauses and coalesces silent refreshes while the list scrolls, and drops unused IDE tooling jars from the shrunk debug APK.
* Track rows resolve the primary artist once per artist instead of twice per binding.
* Startup no longer blocks the main thread on the stream cache disk load or the DataStore cache-limit read, and delays the InnerTube/WebView playback warmup by 5 seconds so Home's first frames paint without the 2.2 s cipher warmup competing for CPU and GC.

### 🐛 Fixed

* Lyrics fullscreen: guarded the system-bar hide/show calls against window/insets failures and reset fullscreen and controls state explicitly on exit and back.
* Settings About flag accessibility label now reads South Africa (Afrikaans: Suid-Afrika) instead of India.

### 🌍 Changed

* South Africa is the default InnerTube content region for English/System selections when no supported device country applies, replacing the US fallback.
* JioSaavn is now opt-in (off by default) instead of default-on, because it is an India-only catalogue.

## [3.4.12] - 2026-12-21

### 🐛 Fixed

* Rewrote `AudioTagWriter.findOpusTags` with plain loops instead of nested `forEachIndexed` lambdas. The captured `packetIndex` synthetic variable crashed R8 9.4 in minified builds (`Cannot constrain type: BOTTOM ... constraint: INT`).

## [3.4.11] - 2026-12-21

### 🐛 Fixed

* Fixed the minified CI debug build: R8 9.4 crashed optimizing `AudioTagWriter.findOpusTags` (captured `packetIndex`). The class is kept intact and the debug shrink uses a debug-only `-dontoptimize` rule (AGP 9 no longer accepts `proguard-android.txt`).

## [3.4.10] - 2026-12-21

### 🐛 Fixed

* Fixed the minified CI debug build: R8 9.4 crashed optimizing `AudioTagWriter.findOpusTags` (captured `packetIndex` in a nested lambda). The class is kept intact, and the debug shrink uses the non-optimizing ProGuard rule set.

## [3.4.9] - 2026-12-21

### ⚡ Changed

* APK size: dex files are compressed again (AGP 9 stores them raw for minSdk 28+), cutting about 90 MB from the debug APK.
* CI debug APK now runs R8 code and resource shrinking (without renaming), dropping unused Material icons, debug tooling and translations.
* Wrapped background art converted from PNG/JPG to WebP for a smaller install package.

## [3.4.8] - 2026-12-21

### 🐛 Fixed

* Fixed the typography math test's Truth assertion so the UI verification test task compiles.

## [3.4.7] - 2026-12-21

### 🐛 Fixed

* Display and large headline line heights now clear the 1.25x glyph-bounds rule (44/56, 36/46, 30/39, 26/33). The typography math test caught three styles that were slightly too tight.

## [3.4.6] - 2026-12-21

### ✨ Changed

* Shared screen headers use the tighter 22 sp title and one-line 12 sp subtitle with 16 dp side padding.
* Home account pill keeps its username on one line so it no longer grows a tall two-line capsule.
* Navigation rail keeps its 60/64 dp height with the faster v3.4.1 springs and lighter glass.

## [3.4.5] - 2026-12-21

### ✨ Changed

* Library filter row is now an iOS-style segmented track with a raised selected pill instead of connected Material toggle buttons.
* Local hub tabs and sort pill use soft accent tints and neutral surfaces with 44 dp touch targets.
* Search fields are 48 dp tall with 12 dp corners, single-line placeholders, and a subtle focus ring.
* View toggle buttons are 44 dp and sit on the neutral card surface.
* Grouped rows use tighter radii (18/4 dp) and a 2 dp hairline gap for a cleaner inset-list look.

## [3.4.4] - 2026-12-21

### ✨ Changed

* Redesigned the mini player bar with an iOS-style rounded card, rounded-square 48 dp artwork, one-line 15 sp title and 12 sp artist.
* Mini player play/next buttons are 44 dp with the 10 dp artwork inset; the progress line is now a 2 dp capsule.
* The Material 3 mini bar uses a neutral card surface instead of a bright primary container.

## [3.4.3] - 2026-12-21

### ✨ Changed

* Now Playing shows progress time and total time (for example `1:23` / `4:03`) on the seek bar.
* Tap the styled progress-time pill to toggle between elapsed time and time remaining (`−2:40`). No extra button; it has a 44 dp hit area and tabular digits so the width stays stable.
* Added the same toggle and total label to the full-screen lyrics controls.
* Long durations (podcasts over one hour) format as `1:01:01`.
* Replaced the thick vertical seek thumb with an iOS-style 5 dp progress line and a round knob that grows while dragging.
* Now Playing title and artist use the tighter type scale (20 sp bold title, 15 sp artist); long artist lists wrap instead of clipping off-screen.

### ✅ Tests

* Added seek-time label tests: default/toggled modes, clamping, unknown duration, hours, and complement math.

## [3.4.2] - 2026-12-21

### ✨ Changed

* New app typeface: Figtree (open SIL OFL) with a Spotify-style geometric feel, bundled as a 62 KB variable font replacing the 4 MB Google Sans Flex file. Lyrics, widgets and share cards use it too.
* Tighter iOS-like type scale: 22 sp screen headers, 20 sp Now Playing title, 15 sp list titles, 14 sp body and 12 sp captions, with explicit 1.3-1.45x line heights.
* Added `TabularNumbers` style helper for stable ticking times.

### 🛠️ Fixed

* Library and Home list rows trimmed redundant metadata (track number, duration, codec pill) so titles keep their width and stop truncating.
* Smaller 48 dp artwork and 12 sp secondary text bring rows closer to Apple Music density.
* Playlist and grid card subtitles are single-line; card titles use the tighter 13 sp style.
* Added type-scale math tests (minimum size, line-height ratios, ordering, system fallback).

## [3.4.1] - 2026-12-21

### ⚡ Performance

* Switched Material motion to the calmer standard scheme and made the player sheet spring snappy (open/close settle in about 0.2 s instead of 0.4 s).
* Removed jelly overshoot from shared press and layout springs.
* Cut glass blur cost across controls, headers and navigation bars; softened header lens and tint.
* Lowered the fluid artwork background resolution, blur and update rate.
* Replaced the three infinite mini-player wave transitions with one phase and removed the looping Home "Now Playing" badge pulse.

### ✅ Tests

* Added math tests for spring settle times and overshoot, and wired UI tests into the Android debug workflow.

## [3.3.2] - 2026-12-21

### 🧹 Changed

* Moved GitHub issue templates and Dependabot config to the root `.github/`.
* Removed stale nested Android workflows, old badges, outdated builds note, root `ARCHITECTURE.md` stub and old `git-tags.sh`.
* Updated docs for the `apps/` layout and noted the native app separately from the legacy Capacitor wrapper.

## [3.3.1] - 2026-12-21

### 🧹 Changed

* Moved `android/`, `api/` and `web/` under `apps/` so every runnable app has one clear home.
* Updated CI workflows, Docker files, Render config, scripts, docs and path-sensitive tests for the new layout.
* Added a repository map to the root README and AGENTS guide.

## [3.2.5] - 2026-12-21

### 🛠️ Fixed

* Feed and home card titles now use two lines by default, so long titles stop showing as "...".
