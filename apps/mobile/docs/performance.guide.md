# 06 — Performance Guide

Performance is a feature here. The Android app went through a dedicated
performance pass (v3.4.x). This file turns those lessons into React Native
rules.

**Targets**

| Metric | Target |
|--------|--------|
| UI frame time | ≤ 16.67 ms (60 fps) on mid devices; ≤ 8.33 ms on 120 Hz |
| Player open (mini → full) | First frame of animation < 100 ms; settle ~210 ms; no dropped frames |
| Cold start to first content | < 2.0 s on mid Android; splash held until hydrated, never a white flash |
| Tab switch | Instant (tabs kept mounted) |
| Feed scroll | No dropped frames on a mid Android; `< 0.5%` dropped frames best effort |
| Artwork memory | Disk cache bounded; no full-resolution bitmaps for list thumbs |
| Lyrics | 60 fps karaoke on mid device; ≤ 2 ms/JS frame (worklets only) |
| APK/IPA | Reasonable size; fonts/art lazy-loaded; no unused assets |
| Battery | No loops when hidden/backgrounded; audio clock not waking JS unnecessarily |

---

## 1. Lessons from the Android app (and the RN equivalent)

These were real measured issues fixed in v3.4.1–v3.4.9.

| Android problem (measured) | Fix in Android | RN rule |
|----------------------------|----------------|---------|
| Endless marquee redrew the player every vsync (~90 fps on tablet, ~50 fps for first minute) | `playingMarquee` runs **one pass** then rests; stops when paused/hidden | Use a one-shot marquee (Reanimated `withRepeat(..., 1)`), never an infinite loop on visible text; cancel when not playing |
| Looping ambient animations in off-screen tabs kept requesting frames | `AmbientAnimationsGate` + `rememberAmbientFloat` stops loops when covered/hidden | Single `AmbientGate` store; every loop checks it; stop on `AppState` != active and when a route is blurred |
| Full-screen alpha page transitions made HWUI copy the page every frame | Pages slide only; no alpha/scale on full-screen pages (except short "restored motion" routes) | Native stack transitions; avoid animating opacity on full-screen containers |
| Full player open stuttered because composition/measure happened in the first animation frame | Pre-mount player for two frames before starting the spring | Render full player `opacity: 0` offscreen, wait 2 frames (`requestAnimationFrame` ×2 or `useFrameCallback`), then start animation |
| Back from a pushed screen rebuilt Feed in ~90 ms frame | Keep MainShell composed under pushed routes (kept shell); only hide drawing | Keep tabs mounted in root stack; never unmount tabs on push |
| Re-emitting color scheme in `Theme` recomposed whole app | Color scheme is not animated across the whole tree | Keep theme in a store; only components reading changed slices re-render; animate color in leaf styles |
| Multiple glass blur passes / layered lens shaders during scroll | Lighter blur recipe (8/12 dp), one captured backdrop, no per-frame luminance readback, no ambient glass loops | Glass/blur only on small overlays and bars; never on scrolling list content; use pre-blurred images for player backgrounds; limit concurrent `BlurView`s |
| Player was drawn under opaque full player and still re-rendered | Stop drawing content when covered | Use `opacity 0` + `pointerEvents="none"` or conditional render for covered heavy layers |
| Progress updates at 60 fps recomposed UI | Throttle progress UI to 1 s or >2% change; animate transforms via layer values | Keep audio position in a shared value / subscription; update visible text at most 2–4 Hz unless scrubbing; never `setState` per tick |
| Luminance readback for glass caused stutter | Fixed luminance 0.5 | Do not read pixels per frame (no `takeSnapshot` loops) |
| Clipping full-screen list at rest added GPU work | Clip only during predictive-back gesture | Avoid `overflow: 'hidden'` on huge scrolling containers unless needed; clip small shapes |
| Whole-deck artwork backgrounds animated per frame | Static blur fallback, pause rendering when covered | Prefer pre-blurred / pre-tinted assets; crossfade opacity only |
| Duplicate keys crashed feed | Dedupe shelves by ID/title | Always unique stable keys; never index-as-key for reorderable data |
| Recomposition from `staticCompositionLocalOf` etc. | Split reads into layout/draw | Narrow Zustand selectors; split contexts (theme vs motion vs flags); avoid object literals in selector results (use `useShallow`) |
| Fonts 4 MB Google Sans Flex → Figtree 64 KB | Variable font single file | Load only Figtree + used weights; lazy-load decorative fonts |
| Debug APK 146 MB (raw dex + 11k icons) | Compress dex, R8 shrink in CI, WebP images | Keep bundle lean: no icon font packs with all icons; import icons per name; Hermes; tree-shake; `expo-image` instead of bundled art |

RN pitfalls that did not exist on Android:

- **JS bridge / worklet boundary.** Any animation or gesture running on JS
  thread will jank under load. Use Reanimated worklets for all gestures and
  continuous animations; `runOnJS` only at gesture end.
- **Context re-render storms.** One giant context re-renders the world.
  Prefer Zustand selectors + split small contexts.
- **Inline style objects.** They recreate on every render; use
  `StyleSheet.create` or Reanimated styles.
- **Unmemoized FlashList rows.** Every row must be `memo` and receive stable
  props/callbacks.
- **Large images.** `expo-image` must decode at display size (`contentFit`,
  CDN resize params, `allowDownscaling` / cache policy — verify SDK 58 API).
- **AsyncStorage.** Slow and JSON-string based; use MMKV or SQLite for
  anything hot or large.
- **Hermes + Intl.** Use cached `Intl.NumberFormat`/`DateTimeFormat`
  instances, not created per render.
- **React Compiler.** Enabled in `app.json`; still write memo-safe code and
  keep components pure (no mutation during render).

---

## 2. Architecture choices that protect performance

1. **Tabs stay mounted.** Root layout renders the tab navigator; pushed
   screens are a stack above it. Player is a root overlay.
2. **Stores by domain, not one store.** `usePlayerStore`, `useQueueStore`,
   `useLibraryStore`, `useSettingsStore`, `useUIStore`, `useDownloadStore`,
   `useThemeStore`. Components select only needed fields.
3. **Server state separate.** TanStack Query for feeds, search, artist,
   album, playlist details, lyrics. `staleTime` tuned (e.g. 5 min), cache
   hydrated from disk for offline first paint.
4. **SQLite for library.** Tables: tracks, liked, playlists, playlist_tracks,
   history, stats, downloads, lyrics cache, recent searches, excluded.
   Indices on videoId, playlist_id, played_at. Use prepared statements.
5. **Playback position out of React state.** Keep the clock in the audio
   module; expose an event/subscription. Components that display progress
   subscribe at throttled rate. Lyrics/seek use Reanimated shared values or
   Skia; JS only for line changes.
6. **Queue in a store with selectors.** Queue list stable keys; mutations
   immutable; no full list re-render on progress changes (progress lives in
   the audio layer, not in queue items).
7. **Images through one component.** `Artwork` sets
   `cachePolicy="memory-disk"`, `transition={350}`, `recyclingKey`,
   `priority`, `placeholder`, `contentFit="cover"`. Prefetch next track's
   artwork + current queue window; cancel prefetch outside a screen.
8. **Audio prefetch / streaming.** Stream URL resolution is async and can be
   slow; start resolving the next track when the current one starts. Cache
   resolved URLs per track for a short TTL. Avoid resolving the whole queue.
9. **Code splitting with Expo Router.** Screens are routes → bundler splits
   automatically. Keep heavy modules (Skia, Wrapped slides, AutoEq, Jam,
   imports) out of the initial bundle; dynamic `import()` inside routes.
10. **Fonts at startup only if used.** Figtree must be loaded before first
    paint (hold splash); decorative fonts loaded lazily in Wrapped / themes.

---

## 3. Lists (FlashList)

Rules:

- Use `@shopify/flash-list` for every list with more than ~20 rows.
- Stable `keyExtractor` from item identity (`videoId`, `playlistId`, etc.).
- `getItemType` for heterogeneous rows (feed sections, search results) so
  recycling pools don't thrash.
- `estimatedItemSize` accurate (measure the real row; update when density or
  card size changes).
- Memoized row components: `React.memo`, stable callbacks (`useCallback` or
  passed from a stable map), no inline lambdas per row if avoidable.
- Do not render nested vertical lists inside a FlashList; flatten sections
  into items with header item types.
- Horizontal rows: separate horizontal FlashList with `estimatedItemSize`
  from the card width (`CardTokens` logic: 42% screen width, clamped 132–200).
- Avoid re-rendering all rows on selection/filter change: keep selection in
  row-local state or in a store selected per-row (`useStore` in the row).
- `removeClippedSubviews` is default-ish on Android — verify; do not nest
  ScrollViews.
- Swipeable/draggable rows: Gesture Handler gestures should not conflict with
  vertical scroll. Use `activeOffsetX`, `failOffsetY` for swipe rows and
  long-press activation for drag.
- Avoid `LayoutAnimation` and Reanimated `layout` props on every row during
  scroll; only animate discrete row changes.

Feed-specific: skeleton rows while loading must match the final card
dimensions exactly to avoid layout jumps.

---

## 4. Images and artwork

- One `Artwork` component. Variants: list thumb (small decode target),
  card cover (card size), hero/full player (larger), background blur
  (separate pre-blurred/low-res asset).
- `expo-image` props to use (verify SDK 58 names in docs):
  `source`, `placeholder` (blurhash/thumbhash), `transition={350}`,
  `contentFit="cover"`, `cachePolicy="memory-disk"`,
  `recyclingKey={item.id}` (important in recycled lists), `priority`.
- YouTube thumbnails: request the right size (`mqdefault`/`hqdefault`/`maxres`)
  instead of original; upscale only where needed (hero).
- Blur backgrounds: never blur full screen in real time on Android. Use
  Skia `ImageFilter` once or pre-blur image on the API or via a one-time
  cached low-res copy; crossfade between cached backgrounds.
- Palette extraction: cache by artwork URL in SQLite/MMKV; compute off the
  JS thread if possible (module or server).
- Limit memory cache size; clear image cache on "Clear cache".
- Prefetch: next track artwork, next queue item, and visible screen's list
  on idle (`InteractionManager` or `requestIdleCallback` shim). Cancel
  prefetch when leaving route.

---

## 5. Animation performance

- Reanimated worklets only for transform/opacity. `withSpring` configs from
  `motion.tokens.ts`. Prefer `useDerivedValue` over `useAnimatedReaction` when a
  derived style can be computed directly.
- Do not animate layout props (`width`, `height`, margins) in JS; use
  `scaleX/scaleY`, `translateX/Y`, or Reanimated layout animations on
  discrete changes only. Where layout must change with scroll (collapsing
  header), use an animated style driving transform or use a small number of
  native-driver style props.
- Blur: only small surfaces or precomputed backgrounds; iOS glass via
  `expo-glass-effect` is GPU-native; Android blur with `expo-blur` is
  expensive — prefer translucent solid or pre-blurred image on Android.
- Skia: use for lyric karaoke, waveforms, mesh gradients, charts, like
  particles, Wrapped. Keep shader work minimal; cache paths/layouts; release
  resources on unmount. Skia canvas updates must be driven by shared values
  / `useFrameCallback`, not React state.
- Loops: all gated by `useAmbientActive()` (visible + app active + reduced
  motion off). One-shot for marquees and entrances.
- Reduced motion: `useReducedMotion()` from Reanimated already respects the
  system; combine with app setting; snap instants and disable loops.
- Measure: Reanimated frame callback logging in dev; Flipper / React
  DevTools profiler (verify tooling for RN 0.88); Android Studio profiler;
  Xcode Instruments; Flashlight for CI/device perf (verify support).
- Avoid 3D transforms/perspective unless needed; avoid large shadows on
  Android (use elevation only where needed).
- Don't trigger layout animation on scroll; use `useAnimatedScrollHandler`
  and write to shared values.

---

## 6. Audio and playback performance

- Single audio player instance (adapter around `expo-audio`). Pause and
  release when stopped long enough.
- Resolve stream URLs lazily (next track at current start), expiry-aware.
- Buffer range logic: follow API guidance (chunked ranges) — do not issue
  open-ended requests.
- Prefer streaming quality default that starts fast; hi-res upgrade is
  optional (if supported by API/player).
- Do not run timers at high frequency for progress. Use audio module
  `playbackStatusUpdate` throttled (e.g. 250–1000 ms) and interpolate on the
  UI for the seek bar. When scrubbing, stop following the clock.
- App background: keep only the audio + metadata service active; pause all
  visual loops; drop heavy screens if needed (but keep state).
- Memory: avoid decoding large artwork for lock-screen controls; use medium
  art.
- Lock-screen/metadata updates happen only on track/state change.
- Fade-out sleep timer uses small interval only during the last 5–10 s.

---

## 7. Startup performance

Order at cold start:

1. Native splash shown immediately (configured in `app.json`; dark/light
   splash variants if possible).
2. Load critical resources: Figtree font, settings + theme from MMKV
   (synchronous), minimal session state.
3. `SplashScreen.preventAutoHideAsync()` at module scope; hide when fonts
   + theme + root layout ready.
4. Render shell skeleton (tab header + skeleton list) immediately; hydrate
   TanStack Query cache from persisted cache (feed, library summary).
5. Warm tasks on idle: audio module init, SQLite migrations/open, image
   cache prune, feed refresh, sync tasks.

Do not: block first render on network, load decorative fonts, import Skia
at app root (only in routes that need it), or initialize the player UI
before a track exists. Use dynamic `import()` for heavy routes.

---

## 8. Navigation performance

- Native stack (`react-native-screens`) with `freezeOnBlur` where safe.
- Keep tabs mounted; do not detach inactive tab screens completely if state
  restore is expensive — use `detachInactiveScreens` carefully and test both.
- Set `animation: 'slide_from_right'` (iOS/Android) to match the Android
  forward/back slide; `animationDuration` ~250–300 ms; native interactions
  for back.
- Avoid mounting the full player until the first track exists; pre-mount
  before opening (two frames).
- Use `router.replace`/`dismissTo` to avoid stacking duplicates (Search,
  Settings single top); drill-downs push new entries.
- Cancel pending navigation/data on unmount (AbortController in queries).

---

## 9. Memory and battery

- Unmount route-heavy effects; cancel subscriptions, timers, prefetches,
  Skia resources, audio listeners in cleanup.
- Do not keep several full-screen blurred layers alive.
- Cap image cache; clear with Storage screen; check memory warnings.
- SQLite writes in transactions/batches; WAL mode; avoid main-thread heavy
  queries (use async API; paginate).
- Avoid waking JS every frame while backgrounded; stop `useFrameCallback`
  loops on blur/background.
- Use `AppState` to pause ambient animations, lyric clocks, Wrapped ticks.
- HTTP: keep-alive via shared client; coalesce requests; backoff retries;
  cache GET responses; never poll feed in background.

---

## 10. Bundle size (RN)

- Hermes enabled by default in Expo SDK 58; keep it.
- Imports: never import a whole icon pack or library namespace. Use named
  imports or a generated icon map.
- No duplicate date/i18n libraries; lazy-load locales.
- Assets: SVG icons where possible; compress Wrapped/hero images (the Android
  app converted 4.4 MB Wrapped art to 0.5 MB WebP — do the same).
- Fonts: only Figtree variable + lazily loaded decorative fonts.
- Measure with `npx expo export` / EAS build size analysis; check
  `expo-doctor`; no dev-only packages in production bundle.
- Avoid polyfills not needed by Hermes.

---

## 11. Monitoring and verification

- **Dev:** React DevTools profiler, Reanimated logger / frame callbacks,
  Flipper or Rozenite (verify RN 0.88 support), `npx expo-doctor`.
- **Device tests** (every phase):
  - Cold start twice (first load vs warm cache), record time to interactive.
  - Feed scroll 10 screens, fast fling; look for dropped frames.
  - Open/close full player 10 times (mini ↔ full) — no dropped frames.
  - Lyrics karaoke for 2 minutes (word-synced) — frame rate and battery.
  - Wrapped 10 slides — smooth transitions, no memory growth.
  - Background audio 30 minutes with screen off — battery and state.
  - Offline launch — cached home/library visible.
- **Automated:** CI typecheck/lint/tests; optional E2E smoke with Maestro
  (verify Expo 58 compatibility) for launch → play → open player → lyrics.
- **Budgets:** keep a `PERF.md` note of measurements per release. Any
  regression blocks merge.

---

## 12. Per-screen performance checklist

Before marking a screen done:

- [ ] No `useState` updated on scroll/gesture frames.
- [ ] Lists use FlashList with stable keys, `getItemType`, `estimatedItemSize`.
- [ ] Rows are memoized; callbacks stable; selectors narrow.
- [ ] Images use `Artwork` (recyclingKey, placeholder, cache, transition).
- [ ] Animations run in worklets; transforms/opacity only; no layout thrash.
- [ ] Loops gated by `useAmbientActive()`; stop when blurred/backgrounded.
- [ ] Loading skeleton matches layout; no empty flash.
- [ ] Heavy imports (Skia, charts, Wrapped) are route-level / lazy.
- [ ] Cleanup cancels queries, timers, listeners, prefetches.
- [ ] Works with reduced motion, large font (capped), RTL, tablet width.
- [ ] Tested on both platforms and one mid/low-end Android device.
- [ ] No console logs in production; no unhandled promise rejections.

---

## 13. Do / Don't

| Do | Don't |
|----|-------|
| Use Reanimated shared values for motion | `setState` inside `onScroll` or per frame |
| Keep tabs mounted under stacks | Unmount/rebuild tabs on navigation |
| Pre-mount the full player before animating | Start a spring while composing a heavy tree |
| Animate transform/opacity | Animate width/height/flex in JS |
| Precompute/pre-cache art and blur | Real-time blur of full-screen art on Android |
| One audio player + throttled status updates | Poll position in a 60 Hz timer in React |
| Use FlashList with typed items | `ScrollView` with `.map` for large lists |
| Lazy-load heavy routes and fonts | Bundling all fonts/icons/screens upfront |
| Gate loops on visibility + AppState + reduced motion | Infinite animations that never stop |
| Measure on a real mid device | Assume the simulator frame rate is real |
