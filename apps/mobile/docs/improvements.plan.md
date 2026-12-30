# 08 — Improvements and Port Plan

The RN app must not just match Android. It must look better, feel smoother,
and be easier to use on both iOS and Android. This file lists the upgrades
and the order to build them.

---

## 1. Product principles (the "way better" bar)

1. **Spotify-level polish, Apple-level motion.** Clean hierarchy, calm
   surfaces, album art as the hero, restrained glass, springs that feel
   physical, never bouncy or slow.
2. **Fast by default.** Every screen shows something useful instantly (cached
   content + skeleton). Nothing waits on a spinner.
3. **Thumb-first.** Primary actions live in the bottom third. Sheets slide
   up. Swipes do the obvious thing (queue, skip, dismiss).
4. **One design system, two native accents.** iOS gets SF Symbols, native
   swipe-back, glass where available, iOS haptics. Android gets Material
   ripple, predictive back, dynamic color, 48 dp targets, M3 motion where
   appropriate.
5. **Honest UI.** No dead controls. If a native feature is not ported, its
   setting is not shown.
6. **Accessible and local.** Dynamic type, RTL, 37 locales available for
   porting, reduced motion, contrast.

---

## 2. UI/UX improvements over Android

### 2.1 Global

- **True glass on iOS 26** with `expo-glass-effect` (interactive buttons,
  bars, mini player). Android fallback: translucent surfaces + pre-blurred
  art, no live blur in scroll content.
- **Unified segmented controls** (`IosSegmentedChipRow` was added late in
  Android v3.4.5; RN starts with them everywhere: playlists, local hub,
  settings pickers, lyrics options).
- **Consistent inset groups** (18/4 dp rows, 2 dp gap, 28 dp container) across
  settings, track menus, queue and sheets.
- **One bottom sheet system** with the same radius, scrim, drag handle,
  spring and max width on both platforms (Android currently mixes M3 sheets,
  dialogs, and custom overlays).
- **One icon set** (rounded, 24 dp default) with SF Symbols on iOS. Android
  used 264 Material icons, some mixed styles.
- **Typography**: Figtree scale from `01`; enforce 1-line truncation everywhere
  (Android had late fixes for two-line headers, tall pills, long names in
  Hindi/Marathi). Titles never wrap in rows; artist credits use FlowRow in
  the full player only.
- **Safe areas and tablets**: max content width 680 dp, two-column grids on
  tablets, landscape player.
- **Skeletons that match final layout** on every data surface; no layout
  jumps.
- **Offline banner** with cached content and queued mutations.
- **Haptics settings** with per-action control (like Android's global toggle,
  plus optional "strong/light" later).

### 2.2 Player

- **Morph from mini player** with the exact Android spec but using Reanimated
  worklets; pre-mount full player. On iOS also add a **dismiss by edge swipe
  down** outside the artwork.
- **Floating island mini player** (redesign): more compact when idle, expand
  to the classic card while playing; subtle progress ring on the play button
  OR the 2 dp line (design choice, test with users). Keep the Android new
  card as base: 24 dp rounded card, 48 dp rounded-square artwork, 15/12 sp
  text, 44 dp buttons, 2 dp progress.
- **Animated play/pause** (crossfade + ±22° spin), skip nudge, play pulse,
  and a **new like animation** using Skia particles (short, ≤ 1.6 s, reduced
  motion aware).
- **One seek bar** supporting default, wavy and waveform without layout
  jumps; 5 dp capsule, 44 dp pill time with tap-to-toggle elapsed ↔ total ↔
  −remaining (default: elapsed / total, tap flips; haptic).
- **Interactive scrub preview**: time bubble above thumb while scrubbing
  (improvement over Android), with haptic ticks.
- **Lyrics**: one Skia renderer for Wave/Flow/Halo styles; word-level fill,
  soft glow only on active words, duet staging, translation/romanization,
  18% anchor, fade masks, tap-to-seek, follow pause on manual scroll,
  smooth line transition (420 ms pre-lead). This is the hardest and most
  visible "wow" part — prototype early.
- **Now Playing background**: start with two styles — Fluid (Skia drifting
  mesh/blurred art) and Static Blur — then add Monet/solid. Crossfade
  350 ms between tracks. Pause rendering when covered/backgrounded. Beat
  sync optional (P2).
- **Now Playing designs**: ship Classic and one alternative (Orbit/Focus),
  not five at launch.
- **Queue**: cleaner sections (Now playing / Up next / History), taller drag
  handle, spring row lift, swipe remove with Undo, swipe to playlist.
- **Sleep timer** as a draggable countdown pill (Android parity) with a
  cleaner ring and fade-out in last 10 s.
- **Mini lyrics** line above title with vertical slide; tap to open Lyrics.
- **Audio controls sheet** only for supported features (volume, speed if
  available, sleep timer, output info). No native EQ/DSP controls shown
  when unavailable.
- **Landscape player**: artwork pane + controls/lyrics pane.

### 2.3 Feed and discovery

- **Card system** from `CardTokens` (42% cover height, 4 dp radius, fixed
  42 dp text block) — unified square/wide/featured/community/episode cards.
- **Shelf containers** with 28 dp radius, clear "See all", skeleton rows.
- **Pinned chips** with stronger selected state and animated pivot.
- **Spotlight pager** with parallax art and page indicator; no infinite
  auto-loop.
- **Feed personalization**: reorder/hide sections (parity), quicker access
  in-page ("Hide this shelf") via long-press.
- **Discover cards** with richer imagery and play button overlay.
- **Search**: instant suggestions with highlighting, top result card, recent
  searches with art, filter pills that persist while typing, empty state
  that teaches (e.g. "Search songs, albums, artists, podcasts").
- **Moods/Genres** mosaics/graphs redone with vivid tiles and smoother bar
  animation.

### 2.4 Library

- **Library tab** (parity + polish): iOS segmented filter, search,
  grid/list, hero cards (Library, Downloads, Local, Liked), pinned section.
- **Playlist detail** with collapsing hero, inline edit mode (drag reorder
  with haptic lift), cover collage, export, pin, and quick "Add to queue".
- **Downloads**: clear grouping (Active / Queued / Done / Failed), progress
  rings, retry/resume, storage estimate, background download notice.
- **Local music**: permission explainer, source picker, tabs, multi-select
  actions as a floating glass toolbar (Android `FloatingToolbar`), batch
  offline playlists.
- **Liked Songs** as a first-class hero playlist with heart gradient.

### 2.5 Stats, Wrapped

- **Home/Stats**: collapsing header (Android parity) with count-up stats,
  podium cards with subtle parallax, history list.
- **Listening stats**: Skia charts with entry animations, tap-to-inspect,
  time range control; export CSV.
- **Wrapped**: same 10-slide story + soundtrack, recreated with Skia mesh
  gradients, rolling odometers, spring text reveals, per-slide palette from
  artwork. Hold-to-pause, tap zones, swipe, per-slide progress segments.
  Share cards. This is a showcase feature — budget serious design time.
  (Android bundled custom art; RN can ship those WebP assets or new
  generated art — keep size small.)

### 2.6 Settings

- **Searchable settings** with fuzzy search (Android parity) and category
  grid.
- **Grouped rows** (28 dp container, 18/4 dp rows, 2 dp gap) with 36 dp icon
  badges and semantic container colors.
- **Live previews** in pickers (seekbar style, now-playing designs, accent
  presets, theme mode).
- **Honest sections**: hide USB/DAC/DSP/AutoEq hardware items, cast, wear,
  widgets, Discord, update APK, provider modules if not ported.
- **Backup/restore**, language, theme, appearance, network/download/audio
  preferences that the RN app supports.
- **Diagnostics** (logs, version, device info, copy button) as P2.

### 2.7 New ideas worth doing (not in Android)

- **Scrub-time bubble** with thumbnail preview when available.
- **Up-next chip** in the mini player (2-line expandable card on drag up
  before full open? optional).
- **Playback speed chip** on Now Playing (if audio supports).
- **Queue preview** in the full player header ("3 of 12").
- **Command palette / global search** accessible from anywhere via the tab
  bar search button (Android pushes a separate search screen).
- **Smart library filters** (downloaded, local, liked, generated).
- **Offline-first feed cache** with last-updated indicator.
- **Haptic "detent"** on seek bar snap points for long tracks? optional.
- **Interactive swipe actions on playlists** (pin/download) consistent with
  queue.
- **Onboarding** for guest mode, YouTube login and theme (first run only).
- **Tablet split view** for library/player.
- **Widgets / Live Activities / Dynamic Island** (P3, native extras later).

---

## 3. What RN can do better than Android (technical)

- One codebase for iOS + Android UI (Android already had a separate web
  app and iOS had nothing native).
- iOS native stack gestures, SF Symbols, glass, and haptics for free.
- Skia gives a single high-quality renderer for lyrics, waveforms, charts,
  like particles, mesh gradients.
- Expo EAS builds/updates simplify release (once EAS is configured).
- Typed routes + TypeScript + generated API types reduce navigation and API
  bugs (Android had manual route encoding bugs).
- TanStack Query gives cache/retry/refetch policies that Android hand-rolled
  in repositories.
- FlashList recycling for large libraries.

Things to watch: JS main-thread cost, bridge overuse, blur cost on Android,
image memory, audio module feature gaps, background download limitations.
Rules are in `performance.guide.md`.

---

## 4. Phased roadmap

Build in vertical slices. Every phase ends with a working app, checks
passing, and device testing notes.

### Phase 0 — Foundations (1–2 weeks)

- Rebrand the Expo starter: app name Rheoson, scheme `rheoson`, bundle
  identifiers, splash, icons, `userInterfaceStyle: automatic`, predictive back
  enabled, new architecture settings verified.
- Add dependencies (via `npx expo install`): Reanimated (present),
  Gesture Handler (present), FlashList, Skia, expo-image (present), fonts,
  haptics, linear-gradient, MMKV or SQLite, TanStack Query, Zustand,
  expo-secure-store, expo-localization, expo-audio (verify SDK 58 package
  names).
- Theme system (`01`): tokens, Figtree, ThemeProvider, useTheme, AppText,
  Icon, PressableScale, GlassSurface fallback, motion tokens.
- Component primitives (`03` §13 P0 list, non-screen parts): Group/Row,
  Segmented, Sheet/Dialog, Empty/Error/Skeleton/Shimmer, Chip/Pill,
  SearchField, IconButton, Toast.
- Navigation skeleton: root layout, tabs layout with custom tab bar,
  player overlay root, route stubs for P0 screens.
- State skeletons: settings store (persisted), theme store, UI store;
  query client + API client config.
- CI workflow: tsc + lint + tests + expo export; unit tests for
  formatTime/seek labels, spring math tests.

**Exit:** app launches to a skeleton shell in both themes on iOS and Android,
tab bar matches variants, tokens are enforced, CI green.

### Phase 1 — Core music (3–4 weeks)

- Audio adapter + player controller: play/pause/seek/queue/repeat/shuffle,
  background playback, lock-screen controls, state restoration.
- Data layer: choose backend (decision in `05` §4) and implement feed,
  search, track/artist/album/playlist details, stream resolution.
- Mini player (all gestures, animation, compact docking later) + morph to
  full player.
- Full player: Now Playing tab (artwork, background v1 = static blur, title/
  artist, seek bar + time toggle, transport, like animation v1, sheet
  hooks), Lyrics tab v1 (synced + plain, tap-to-seek, 18% anchor, basic
  karaoke), Queue tab (reorder, swipe remove/undo).
- Track context menu sheet + Add to playlist + Liked Songs.
- Feed tab (core shelves + skeletons + pull-to-refresh) and Search tab
  (suggestions, recent, filters, results, top result).
- Library tab (playlists, filter, create, playlist detail, play/shuffle).
- P0 settings that affect these features (theme, appearance core, lyrics
  size/offset, quality if supported).
- Tests + device checks.

**Exit:** user can sign in as guest, browse feed/search, play music with
background audio, manage queue, like songs, create/play playlists, open full
player with lyrics, in both themes. This is the "daily driver" build.

### Phase 2 — Library depth (2–3 weeks)

- Library extras: pin/sort/search, hero cards, grid/list, export.
- Downloads: expo-file-system resumable downloads + background task,
  download manager UI, offline playback, storage screen.
- Backup/restore (JSON), history, settings sync.
- Local music hub (if time; else P1b): media library import, tabs, batch
  playlist.
- Imports: CSV/JSON + link imports via API (YouTube/Spotify if backend).
- Settings completion: appearance (AMOLED, accent presets, dynamic color,
  app icon if feasible, now playing styles, seekbar styles), audio options
  supported, language picker (en first), data/storage.
- Scrobbling (Last.fm) if API keys available.

**Exit:** offline listening works, library management complete, downloads
and backup work, settings honest and complete for supported features.

### Phase 3 — Discovery & showcases (2–3 weeks)

- Discover, Genres (animated bars), Moods mosaic, New Releases, Podcasts.
- Artist + Album detail polish (collapsing hero, related).
- Stats screen (Skia charts), Home/Stats tab polish.
- Wrapped story (10 slides, Skia, soundtrack, share) — the flagship visual.
- Home sections customization; excluded songs; taste/recommendations as API
  allows.
- Lyric share cards; now playing backgrounds v2 (fluid Skia, monet/solid),
  alternative player designs, mini player timeline, mini lyrics.
- Search recognition? (only if backend ready).

**Exit:** full discovery surface and Wrapped live; app looks "way better"
than Android in side-by-side review.

### Phase 4 — Polish & hardening (2 weeks)

- Animation audit against `02`: every transition, gesture, haptic present;
  reduced motion; loops gated.
- Performance audit against `06`: all lists FlashList, images optimized,
  startup < 2 s, no dropped frames in player/lyrics/scroll.
- Accessibility audit (screen readers, targets, contrast, dynamic type,
  RTL).
- Localization pass: port Android strings/locales for the implemented
  screens.
- Tablets + landscape + small screens (320/360 dp) + large fonts.
- Offline/error edge cases; retries; empty states.
- Tests: expand unit/component tests, smoke E2E.
- EAS build profiles, iOS + Android beta builds (TestFlight / internal
  track), crash reporting optional.

**Exit:** release candidate on both platforms.

### Phase 5 — Optional native extras (as needed)

Only after the core is stable: Jam (realtime), YouTube/Spotify connection
sync full flows, widgets, Live Activities, Android Auto/CarPlay, Wear/Apple
Watch, Cast, recognition, Discord, import automation, self-update, tablet
multi-window.

**Explicitly never/not planned:** C++ DSP/EQ engine, USB bit-perfect, DSD,
audio-reactive haptics, companion desktop remote, provider modules.

---

## 5. Definition of done (per screen / feature)

- [ ] Visual matches tokens in `01` (colors, type, radii, spacing, glass).
- [ ] Motion matches `02` (springs, durations, gestures, haptics, reduced
      motion, loop gating).
- [ ] Built from shared components in `03`; no one-off duplicates.
- [ ] Navigation follows `04` (routes, back behavior, kept tabs, params).
- [ ] Feature scope follows `05`; no dead controls.
- [ ] Performance checklist in `06` passed; measured on a real device.
- [ ] Loading, empty, error, offline states exist.
- [ ] Accessibility labels/roles/targets/contrast checked.
- [ ] Strings in i18n catalog; RTL-safe.
- [ ] Pure logic unit-tested; `tsc`, lint, tests, bundle check green.
- [ ] Verified on iOS and Android (or explicitly noted as unverified).
- [ ] Docs updated if a decision changed.

---

## 6. Risks and mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| `expo-audio` (or chosen audio module) lacks a core feature (background, lock screen, stream formats) | Blocks P0 playback | Spike this first in Phase 1; test with a real HLS/YouTube stream early; keep `AudioAdapter` abstraction so a different module can replace it |
| No JS access to YouTube InnerTube resolution | Search/stream unavailable | Use/extend `apps/api`; define API contracts before Phase 1 UI work |
| Skia lyrics performance on low-end Android | Jank in the flagship surface | Prototype in week 1 of Phase 1; profile; limit glow/shader passes; provide fallback simpler style |
| iOS AVPlayer cannot play some streams/codecs | Playback failures | Resolve compatible audio streams from API (muxed audio-only formats); test formats early |
| App size growth (fonts, art, Skia) | Large download | Lazy-load decorative fonts and Wrapped assets; WebP; measure size in CI |
| Scope creep from Android's 40+ features | Never shipping | Strict phases + "deferred list" in `05`; hide unimplemented features |
| Motion regressions (loops, layout animations) | Jank/battery | Review checklist + device testing every PR; AmbientGate enforced |
| Platform divergence (iOS vs Android) | Double work | Shared tokens/components; platform-specific code isolated in helpers |
| Background downloads restrictions (iOS) | Offline feature limits | Test `expo-file-system` background sessions on both platforms; document limitations |

---

## 7. Open questions for the owner

1. **Backend:** Are we extending `apps/api` to power the RN app (search,
   feed, stream, lyrics, downloads) or building a new backend? (Earlier plan
   mentioned a Next.js website/new backend.)
2. **Auth:** guest-first like Android, or Rheoson accounts (Clerk) for sync?
3. **Design:** approve a visual direction before Phase 0 finishes (e.g. a
   Figma/first-screen mock in code: Feed + Mini Player + Full Player).
4. **Visual verification:** who reviews iOS/Android screenshots/video per
   phase? (I can produce simulators/builds only with macOS/mobile tooling —
   verify CI/EAS access.)
5. **Shipped feature list for v1:** confirm the Phase 1 exit list and the
   deferred list in `05` §3.
6. **Brand assets:** confirm app icon, splash, logo (use the Android
   `ic_rheoson_logo_mono` / launcher assets) and Wrapped artwork reuse.

---

## 8. First implementation checklist (when coding starts)

1. Read `apps/mobile/AGENTS.md` (Expo SDK 58 docs rule) and these docs.
2. Add dependencies with `npx expo install` (never guess versions).
3. Replace starter files: remove demo screens/theme; set app.json name,
   slug, scheme, icons, splash, predictive back, orientation policy.
4. Create `src/theme` and `src/components/ui` primitives with tests.
5. Build root layout: providers, font loading, splash gate, query client,
   theme, gesture root, safe area.
6. Build tabs layout with custom nav bar + PlayerLayer stub.
7. Build audio adapter spike (play a test stream, lock-screen controls,
   background).
8. Then Phase 1 items in order: data layer → mini player → morph → full
   player → lyrics → queue → feed → search → library → settings P0.
