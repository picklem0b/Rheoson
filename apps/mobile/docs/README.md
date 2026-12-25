# Rheoson Mobile (React Native) — Port Documentation

> **Status: implementation started.** Phase 0 scaffold is in place: the app
> starts to a themed empty shell. This folder is the guideline for the
> React Native (Expo) remake of the Rheoson Android app for iOS and Android.

Source of truth: the native Android app at `apps/android/` (version **3.5.0**,
code 24), package `com.rheoson.app`. Every behavior described here was read
from that code. When this document and the Android code disagree, the Android
code is the reference for behavior and this document is the reference for the
new design, motion and quality bar.

---

## 1. What we are building

A full UI remake of Rheoson in Expo / React Native.

- **Goal:** look as good as Android, then better. One component library that
  feels native on iOS and on Android without looking like a port of either.
- **Priority 1:** UI and motion quality. 120 fps feel, iOS-style springs,
  correct touch targets, clean typography, no jank.
- **Priority 2:** performance (cold start, scroll, player open, lyrics,
  memory, battery).
- **Priority 3:** feature coverage. Core music flows first. Native-heavy
  features from Android can wait (see `features.map.md`).
- **Not in scope for the first pass:** C++ audio engine, DSP/EQ, USB
  bit-perfect output, Android Auto, Wear OS, Google Cast, home-screen widgets,
  Discord RPC, Canvas/synced-video downloads. The RN app uses Expo's audio
  stack instead.

The app is a YouTube Music client (plus local files, downloads, playlists,
lyrics, stats and a yearly Wrapped story). It has **no Rheoson account
server**: the Android app works standalone. "Login" in Android is Last.fm
scrobbling (plus optional YouTube Music and Spotify connections). Guests can
use the whole app.

---

## 2. Document map

Read in this order:

| # | File | What it covers |
|---|------|----------------|
| 00 | [README.md](README.md) | Scope, principles, target stack, how to use the docs |
| 01 | [design.system.md](design.system.md) | Colors, themes, type scale, shapes, spacing, glass, icons, haptics, motion tokens |
| 02 | [motion.transitions.md](motion.transitions.md) | Every animation and transition in the app, with timings and spring values |
| 03 | [components.guide.md](components.guide.md) | Every UI component: anatomy, sizes, states, behavior, RN mapping |
| 04 | [screens.navigation.md](screens.navigation.md) | Screen map, routes, navigation graph, per-screen layout and connections |
| 05 | [features.map.md](features.map.md) | Full feature inventory, data sources, priority tiers, what to skip |
| 06 | [performance.guide.md](performance.guide.md) | Frame budget, RN performance rules, lessons from Android, checklists |
| 07 | [codeQuality.guide.md](codeQuality.guide.md) | Architecture, state, typing, testing, accessibility, i18n, review checklist |
| 08 | [improvements.plan.md](improvements.plan.md) | Improvements over Android, definition of done, risks |
| — | [execution.plan.md](execution.plan.md) | Agreed phases, exit checks, breakpoints and save-point tags |
| 10 | [gaps.review.md](gaps.review.md) | Gap review: lyric sharing, extra data sources, missing screens, Expo/RN platform and licensing gaps |

Supporting reference:

- Android design rules: `apps/android/DESIGN.md`
- Android repo map: `apps/android/AGENTS.md`
- Android UI source: `apps/android/app/src/main/java/com/rheoson/app/ui/`
- Android data/feature source: `apps/android/app/src/main/java/com/rheoson/app/data/`
- Android strings (1,425 English strings, 37 value-* locale folders):
  `apps/android/app/src/main/res/values/strings.xml`

---

## 3. How to use these docs

1. Build the foundation from `01` and `02` first (tokens, theme, motion,
   primitives). Do not start screens before tokens exist.
2. Each screen in `04` lists the components it uses and the features it
   connects to. Implement from `03` first, then assemble screens.
3. Use `05` to decide scope. Anything tagged **P0** is needed for the first
   usable app. **P3** items are explicitly deferred.
4. Every PR checks against `06` (performance) and `07` (code quality).
5. Use `execution.plan.md` as the delivery roadmap and `improvements.plan.md`
   for the design bar and definition of done.

**Priority tags used in all docs**

| Tag | Meaning |
|-----|---------|
| **P0** | Core. Needed for the first usable build. |
| **P1** | Important. Next after P0. |
| **P2** | Nice to have. After core is stable. |
| **P3** | Deferred / skip. Native-heavy or low value for RN. |

**RN mapping labels used in all docs**

- **Direct** — same component, same behavior, easy in RN.
- **Adapted** — same behavior, new implementation (e.g. Reanimated, Skia).
- **Redesign** — keep the function, improve the look/feel.
- **Defer** — do not build now.

---

## 4. Target stack

From `apps/mobile/package.json` (Phase 0 scaffold — verify versions before
using an API; per `apps/mobile/AGENTS.md`, always check the Expo SDK 58 docs
at `https://docs.expo.dev/versions/v58.0.0/`):

| Area | Package | Version |
|------|---------|---------|
| Framework | `expo` | ~58.1.5 |
| Runtime | `react-native` | 0.88.2 |
| React | `react` / `react-dom` | 19.3.0 |
| Routing | `expo-router` | ~58.1.2 |
| Animation | `react-native-reanimated` + `react-native-worklets` | 4.7.1 / 0.13.3 |
| Gestures | `react-native-gesture-handler` | ~3.3.0 |
| Navigation primitives | `react-native-screens`, `react-native-safe-area-context` | ~4.31.0 / ~5.11.1 |
| Images | `expo-image` | ~58.0.19 |
| Fonts | `expo-font` | ~58.0.12 |
| Glass | `expo-glass-effect` | ~58.0.6 |
| Icons (iOS) | `expo-symbols` | ~58.0.5 |
| Native UI pieces | `@expo/ui` | ~58.2.1 |
| System UI | `expo-system-ui`, `expo-status-bar` | ~58.0.7 / ~58.0.6 |
| Splash | `expo-splash-screen` | ~58.0.16 |
| Web | `react-native-web` | ~0.21.4 |
| TypeScript | `typescript` | ~6.0.3 |

Enabled in `app.json`: `expo-router`, `typedRoutes`, `reactCompiler`,
`userInterfaceStyle: automatic`, scheme `rheoson`, brand icon and dark splash
(`#080809`), predictive back on Android, and app IDs `com.rheoson.mobile`.

Suggested additions (add with `npx expo install <pkg>` so versions match SDK
58; verify each against the SDK 58 docs before first use):

| Need | Suggested package | Why |
|------|-------------------|-----|
| Lists | `@shopify/flash-list` | Cell recycling, fast long lists |
| GPU drawing / lyrics | `@shopify/react-native-skia` | Waveform, karaoke text, ambient gradients |
| Audio playback | `expo-audio` (SDK 58 audio module) | Background audio, lock-screen controls, status |
| Video (optional) | `expo-video` | Synced video / Canvas, if ported |
| Blur fallback | `expo-blur` | Android / non-glass surfaces |
| Haptics | `expo-haptics` | Haptic tokens |
| Gradients | `expo-linear-gradient` | Hero gradients, scrims |
| Storage (KV) | `react-native-mmkv` or `expo-sqlite` | Fast persisted state; SQLite for library |
| Server state | `@tanstack/react-query` | Caching, retries, invalidation |
| Client state | `zustand` | Small stores, selector subscriptions |
| Icons (Android) | `@expo/vector-icons` or a custom SVG icon set | Material Rounded equivalents |
| Localization | `expo-localization` + `i18n-js` or `lingui` | 37 Android locales exist |
| File access | `expo-file-system` | Downloads, cache, exports |
| Background tasks | `expo-background-task` / `expo-task-manager` | Sync, notifications (later) |
| Secure storage | `expo-secure-store` | API credentials, cookies |
| Notifications | `expo-notifications` | New release alerts (later) |
| Blurhash/placeholder | `expo-image` built-in (`placeholder`, `blurhash`) | Artwork placeholders |

**Version rule:** the docs describe behavior and values, not final library
APIs. Before writing code for a library, read the SDK 58 docs. Expo changes
APIs between SDKs.

**Phase 0 app config:** `apps/mobile/app.json` uses name `Rheoson`, slug
`rheoson`, scheme `rheoson`, iOS bundle ID `com.rheoson.mobile`, Android
package `com.rheoson.mobile` (installable beside the native app
`com.rheoson.app`), brand icon and dark splash `#080809`, automatic light/dark
appearance, and predictive back on. Orientation follows the device.

---

## 5. Port principles

These come from the Android code and the 5 mobile design skills used for the
v3.4.x work. They are non-negotiable in the RN app.

1. **Touch targets are 44–48 dp.** Small visual elements (28 dp icons, 36 dp
   pills) sit inside a 44–48 dp invisible hit box.
2. **Minimum text 11 sp.** Line height 1.25–1.4×. Titles truncate cleanly:
   `numberOfLines={1}` with ellipsis for titles/subtitles unless wrapping is
   designed for.
3. **Frame budget: 16.67 ms (60 fps), 8.33 ms on 120 Hz.** Animate only
   `transform` and `opacity` on the UI thread (Reanimated worklets). Never
   animate layout, blur, or colors through React state every frame.
4. **No decorative endless loops.** Loops stop when off-screen, covered,
   backgrounded, or when reduced motion is on. Android measured ~90 fps redraw
   from one marquee and ~50 fps from an ambient loop; the code now gates them.
5. **Pre-mount heavy screens before animating them.** The full player is
   composed and measured for two frames before the open spring starts.
6. **Keep the main tabs alive under pushed screens.** Home/Feed were rebuilt
   on every back press (~90 ms frame) until the shell was kept mounted.
7. **Only one player backdrop / blur source.** Glass and blurred surfaces are
   siblings of their content, never nested inside it.
8. **Spring, don't bounce.** Restrained damping (0.88–0.92), fast settle
   (≤ 250 ms to rest). No jelly wobble.
9. **Respect reduced motion and system animation scale.** One-shot entrances
   and ambient loops disable independently.
10. **Every control has a live consumer.** Do not ship decorative toggles.
11. **iOS-first feel, Android-native details.** Use native navigation
    transitions, SF Symbols on iOS, Material-style fallbacks on Android, edge
    swipe back on iOS, predictive back on Android, platform haptics.
12. **One source of truth for tokens.** No raw colors, radii, or durations in
    feature code. Everything comes from `src/theme`.
13. **The UI is the product.** If a screen needs a custom renderer (karaoke
    lyrics, fluid artwork background, Wrapped), use Skia/Reanimated and keep
    it at 60 fps minimum.
14. **Offline and slow networks are normal states.** Every screen has
    loading, empty, error, and offline states. Use skeletons, not spinners.

---

## 6. Android → RN mapping in one table

| Android | RN / Expo |
|---------|-----------|
| Jetpack Compose | React Native + Reanimated + Gesture Handler |
| Material 3 Expressive theme | Custom token system + React context |
| Hilt DI | Plain modules + React context / hooks |
| ViewModel + StateFlow | Zustand stores + TanStack Query |
| Navigation Compose | Expo Router (`src/app/`) |
| Room + DataStore | `expo-sqlite` + MMKV/AsyncStorage |
| Coil | `expo-image` |
| Media3 ExoPlayer + FFmpeg | `expo-audio` (verify codec support) |
| C++/Oboe/JNI engine | Not ported (P3) |
| Glance widgets | Deferred (P3) |
| Android Auto / Cast / Wear | Deferred (P3) |
| SharedPreferences / DataStore | MMKV (persisted) |
| `collectAsStateWithLifecycle` | Hooks + query subscriptions |
| `AnimatedContent` / `AnimatedVisibility` | Reanimated layout animations / `entering` / `exiting` |
| `HorizontalPager` | Reanimated Pager / `react-native-pager-view` |
| Compose `LazyColumn` | FlashList |
| Compose `graphicsLayer` | Reanimated `useAnimatedStyle` transforms |
| AGSL RuntimeShader | Skia RuntimeEffect / shaders |
| Compose `blur` | `expo-blur` (used sparingly) or pre-blurred images |
| Android `HapticFeedbackType` | `expo-haptics` impact/notification types |

---

## 7. Glossary

- **dp / sp** — Android density-independent pixel / scaled pixel. In RN,
  numbers are dp on Android and points on iOS; the docs write "dp" for the
  shared design unit.
- **Mini player** — the compact bar above the bottom nav.
- **Full player / Now Playing** — the full-screen sheet that morphs out of the
  mini player; has three tabs: Now Playing, Lyrics, Queue.
- **Player Lyrics** — the inline "mini lyrics" strip inside the Now Playing tab
  (distinct from the full Lyrics tab).
- **Wrapped** — the Spotify-Wrapped-style story: 10 timed cards with a
  soundtrack and share cards.
- **Jam** — Listen Together rooms (shared queue, chat, reactions).
- **Feed** — first tab: recommendation shelves.
- **Home / Stats** — second tab: listening stats, podium, history.
- **Library / Playlists** — third tab: playlists, local music, downloads.
- **Liquid glass** — iOS 26-like refractive glass; Android has a custom
  implementation, RN uses `expo-glass-effect` on iOS and a frosted fallback
  elsewhere.
- **Monet** — Material You dynamic color from artwork/wallpaper.
