# 02 — Motion and Transitions (Complete Inventory)

This file lists every animation, transition, spring, duration and gesture
feedback in the Android app. Rebuild all of them in Reanimated/Gesture
Handler, with the same feel or better. Values come from the Android source.

Android reference files (relative to
`apps/android/app/src/main/java/com/rheoson/app/`):

- `ui/common/ExpressiveMotion.kt` — base springs, page transitions, press scale
- `ui/navigation/NavGraph.kt` — route transitions, kept shell
- `ui/common/PredictiveBackScreen.kt` — predictive back transform
- `ui/player/PlayerSheetMotion.kt` — player open/close springs, morph shape
- `ui/player/PlayerHost.kt` — mini ↔ full player container morph
- `ui/player/MiniPlayer.kt` — mini player motion and gestures
- `ui/player/FullPlayer.kt` — full player motion, drag, tabs
- `ui/player/ChromeCollapse.kt` — scroll-driven nav/mini collapse
- `ui/player/PlayerSeekBar.kt` — seek bar, time toggle, scrub haptics
- `ui/player/NowPlayingMiniLyrics.kt` — inline mini lyrics
- `ui/player/LyricsTheme.kt`, `ModernLyricsConstants.kt`, `ModernLyricsRows.kt`,
  `ModernLyricsKaraokeCanvas.kt`, `LyricsLetterWave.kt`, `LyricsLineTransition.kt`
  — lyrics animation system
- `ui/player/PlayerLikeAnimation.kt`, `PlayerLikeButton.kt`
- `ui/player/ExpressiveTransportControls.kt`, `PlayerControls.kt`
- `ui/shell/MainShell.kt`, `MainShellNavBar.kt`, `LiquidNavigationBar.kt`
- `ui/wrapped/` — Wrapped story animations
- `ui/common/AmbientAnimations.kt` — loop gating
- `ui/feed/cards/ShelfCardSkeletons.kt` — shimmer
- `ui/feed/cards/CardSizing.kt`, `CardTokens.kt`

---

## 1. Motion principles

1. **iOS-like springs, not Material bounces.** Damping 0.88–0.92 on spatial
   springs. Effects (opacity, color) use no-bounce springs. Overshoot stays
   under 1% (`MotionVerificationTest`: `< 0.01`).
2. **Fast settle.** Spatial fast < 150 ms, default ~150–270 ms, slow ≤ 250 ms
   to 2%. Player open 98% in ~210 ms. Anything slower than ~300 ms feels
   sluggish and failed review on v3.4.1.
3. **Move with transform and opacity only.** Position, scale, rotation,
   alpha. Never animate width/height/padding in JS. (`ChromeCollapse` does
   animate layout for the nav chrome, but reads progress only in layout/draw
   lambdas — in RN use transforms where possible.)
4. **Spring interrupts keep velocity.** Reanimated `withSpring` does this by
   default. Chrome collapse and sheet drag rely on it.
5. **Pre-mount heavy content.** The full player is composed and measured for
   two frames before opening; the animation never pays composition cost.
6. **Keep hidden content mounted, unplaced.** Home stays mounted under pushed
   screens; the mini player stays mounted during morph and is unplaced after
   fade-out; nav bar stays mounted off-tab. Rebuilding mid-animation caused
   visible hitches.
7. **Gate all loops.** No infinite animation runs when its content is
   covered, off-screen, backgrounded or reduce-motion is on. `AmbientAnimationsGate`
   + `rememberAmbientFloat` in `AmbientAnimations.kt`.
8. **Layer alpha, not per-frame reads.** Scrims and fades use layer alpha driven
   by a shared value; never set React state per frame.
9. **Reduced motion:** check `AccessibilityInfo.isReduceMotionEnabled()` and
   `AccessibilityInfo.isReduceTransparencyEnabled()`; also read Android's
   animator duration scale if possible. Disable one-shot entrances and all
   ambient loops independently (Wrapped does exactly this).
10. **Haptics accompany thresholds and confirmations**, not every frame.

---

## 2. Global navigation transitions

From `NavGraph.kt` and `PredictiveBackScreen.kt`.

### 2.1 Standard push / pop

| Transition | Enter | Exit |
|------------|-------|------|
| Push forward | New page slides in from right (full width, `effectsDefault` spring ~250 ms) | Old page slides left by 25% |
| Pop back | Previous page slides in from left 25% | Top page slides out to the right (full width) |
| No fade or scale on pages | — | Alpha over full-screen pages forced the GPU to copy the layer every frame (removed) |

Do not add a bounce: overshoot would reveal the page below.

### 2.2 "Restored motion" routes

Routes: Settings, DesktopRemote, ListeningStats, Search, Storage, Downloads,
ProviderModules, HomeSections, ExcludedSongs, YouTubeImport, YouTubeLogin,
SpotifyLogin, SpotifyTokenImport, ExternalPlaylistImport.

- Enter: `fadeIn(effectsDefault)` + `scaleIn(spatialDefault, initial 0.92)` +
  `slideInHorizontally(spatialDefault) { it / 24 }`.
- Exit: `fadeOut(effectsDefault)` + `scaleOut(effectsDefault, 0.95)`.
- Pop enter: `fadeIn(effectsDefault)` + `scaleIn(spatialDefault, 0.95)`.
- Pop exit: `fadeOut(effectsFast)` + `scaleOut(effectsDefault, 0.92)` +
  `slideOutHorizontally(spatialDefault) { it / 24 }`.

### 2.3 Kept shell (no rebuild on back)

`RheosonNavHost` renders `MainShell` as a persistent layer under the NavHost.
When a pushed screen covers it, it stays composed and measured; it is only
removed from placement while covered (`layout` + `visibleEntries`). Result:
returning from a pushed screen does not rebuild the feed (was ~90 ms per back
press). RN: use a root stack where the tabs layout stays mounted behind a
stack screen, or a custom overlay navigator; never unmount tabs on push.

### 2.4 Predictive back (Android) / interactive edge back (iOS)

`PredictiveBackScreen` wraps every pushed destination:

- `progress` 0→1 from system back gesture.
- Pivot at the gesture's edge and touch Y (`TransformOrigin(edge 0/1, touchY/height)`).
- `scale = 1 − 0.12 × progress`.
- `translationX = ±28 dp × progress` toward the dragged edge.
- `alpha = 1 − 0.25 × progress`.
- Corner radius `lerp(0, 32 dp, progress)`; clip only while progress > 0
  (clipping at rest cost GPU work).
- Shadow elevation 24 while dragging.
- Commit → reset visuals → pop once. Cancel → spring progress back to 0 with
  `StiffnessMediumLow` (bouncy off).
- Only one back handler per screen (the wrapper). Toolbar back buttons pop
  directly.
- **iOS:** React Navigation / Expo Router native stack gives the interactive
  swipe-back by default. Match the corner/scale feel where custom transitions
  are used; keep edge swipe enabled for pushed screens. Set
  `predictiveBackGestureEnabled: true` in `app.json` for Android.

### 2.5 Safe pop

`NavController.safePopBackStack`:
- debounce 300 ms between pops;
- never pop Splash / Login / MainShell roots;
- never pop when no previous entry;
- ignore if caller is not the current entry / not STARTED;
- ignore when current entry is not STARTED.
RN: guard `router.back()` with a 300 ms lock and route depth check.

### 2.6 Deep navigator behavior

- Drill-down Artist → Artist or Album → Album must push a new entry (no
  `launchSingleTop`) or the view model shows stale data. RN: use unique keys
  or force new screen params; do not collapse detail routes.
- Shell async navigation (`onOpenFeedPlaylist`) only navigates if the shell
  entry is still current.
- `launchSingleTop` is used for Search/Settings/Wrapped/Jam pending routes.
- `GenreExplorer` and `AppRouteNavigator` global bridges navigate from
  context menus anywhere; RN: a global navigation service (`router.push`
  from a plain module) or an event store.

---

## 3. Bottom navigation and main shell

`MainShell.kt`, `MainShellNavBar.kt`, `LiquidNavigationBar.kt`.

### 3.1 Tabs

- 4 tabs: **FEED**, **STATS** (Home), **LIBRARY**, **SEARCH**.
- `HorizontalPager` with `rememberPagerState(pageCount = 3)`; tabs animate
  horizontally with the swipe; nav indicator follows selection.
- Tab state survives pushes (kept shell).

### 3.2 Nav bar variants (setting)

1. **Floating dock (`FloatingNavBar`)** — glass dock 66 dp tall, pill-shaped
   items; selected item expands with label (icon 24 dp, label ~11–12 sp),
   colors animate (`animateColorAsState`), indicator width animates
   (`animateDpAsState`), pill padding animates instead of `animateContentSize`
   (competing width animations clipped the pill). Item height 48 dp.
2. **Liquid nav bar (`LiquidNavigationBar`)** — full-width glass rail with an
   optical lens that samples captured glyphs; selected pill slides/follows;
   compact mode wraps an icon + label; test tags per tab.
3. **MD3 bar** — classic Material 3 full-width bar (setting
   `LocalMd3NavBar`; default on? `LocalMd3NavBar = staticCompositionLocalOf { true }`).

Setting `hideNavTabs` hides labels/tabs; setting `collapsingNavBar` enables
the collapse behavior below.

### 3.3 Collapsing chrome (scroll-driven, setting)

`rememberChromeCollapseState(enabled)` → `ChromeCollapseState`, progress 0→1:

- A scroll direction must hold for **28 dp** (`thresholdPx`) before it
  flips, so fling tails don't toggle.
- Scrolling down collapses (progress → 1); scrolling up or hitting list top
  expands (progress → 0).
- Spring: critically damped (no bounce), stiffness 400 (`StiffnessMediumLow`),
  visibility threshold 0.001.
- Nav bar: over progress 0–0.5, fades to 0, scales X/Y 1→0.7 from the start
  edge bottom pivot; after 0.5 it is unplaced (no touches).
- Compact nav pill: 56 dp circle at start margin 14 dp, bottom margin 12 dp;
  appears over progress 0.3–0.8, alpha lerp 0→1, scale 0.6→1.
- Mini player docks beside the pill with gap 8 dp: shifts X by
  `(56 + 8) dp × p`, Y by `(lift − 12 dp) × p` in layout; control scales to
  0.85; artwork square shrinks via layout constraint; height collapses.
- Off main tabs or when disabled: snap to expanded.

RN: drive this with a Reanimated shared value written from `onScroll`
worklet (FlashList / Animated.ScrollView) — never `useState` per scroll.

### 3.4 Bottom navigation visibility during player morph

- `showBottomNav = no track || expansion < 0.625`.
- Nav bar alpha = `1 − expansion × 1.6`, translationY = `expansion × 96 dp`
  (sinks off the bottom).
- Mini player clearance for lists: 98 dp when mini player active; snackbar
  clearance adds its bottom lift + 80 dp.

---

## 4. Mini player (collapsed player)

`MiniPlayer.kt`, `MiniPlayerTimeline.kt`.

### 4.1 Anatomy and sizing

- Rounded card **24 dp** radius (top corners only when edge-to-edge and not
  glass on phone), horizontal margins 14 dp, max width 680 dp on tablets.
- Artwork 48 dp rounded square (`ArtworkShape`), title 15 sp/20 medium one
  line, artist 12 sp/17 one line, both ellipsized; `playingMarquee` on titles
  while playing and window active: **one marquee pass then stop** (0
  iterations when stopped/not playing).
- Play/pause 44 dp, next 44 dp (10 dp artwork inset); 2 dp progress capsule
  at the bottom (scaleX, updates throttled to 1 s or >2% change).
- "Timeline" variant (`miniPlayerTimelineEnabled && !liquidGlass`): tiny
  seek timeline under the row.
- Material 3 variant uses a card surface; the newer default is a neutral card
  with rounded-square art; artwork scale animates 0.85 on expand? (see
  `m3ArtworkScale`), play/pause corner percent animates.
- Playing wave bars: 3 bars inside a small canvas, one infinite transition
  animated only while playing and active (gated by `AmbientAnimationsGate`).

### 4.2 Play/pause icon animation (`AnimatedPlayPauseIcon`)

- Icon swap via `AnimatedContent`: incoming fadeIn 220 ms + scaleIn spring
  (damping 0.55, stiffness 420, initial scale 0.55); outgoing fadeOut 150 ms +
  scaleOut 150 ms to 0.55.
- Rotation: incoming icon starts at `+22°` (play) or `−22°` (pause) and
  springs to 0° (`damping 0.62, stiffness 460`).

### 4.3 Swipe gestures

- On first drag past touch slop, lock to one axis:
  - **Horizontal** → previous / next past threshold (velocity included).
  - **Vertical down** → dismiss (`stopAndClear`) past dismiss distance;
    vertical up is clamped visually (translationY coerced ≥ 0).
- While dragging: translation follows finger; alpha =
  `1 − |dx|/(actionDistance×4) − dy/(dismiss×4)`, clamped 0.55–1.
- On release: if action resolved → call it, then spring drag offsets back to
  0 (`spatialDefault`); otherwise spring back only.
- Thresholds computed by `miniPlayerSwipeThresholds(density)` from screen
  size/density; RN: define constants in `motion.tokens.ts` (e.g. action distance ≈
  25–30% of width, dismiss ≈ 56–72 dp; port exact formula from
  `MiniPlayer.kt` lines ~330–400 if needed).
- Haptics: ContextClick on tap/expand/play/next/prev, GestureEnd on dismiss.
- Tapping the card expands the player (context click); mini player card is
  the morph origin.

### 4.4 Compact docking

See §3.3. In compact mode the row becomes slim: title/subtitle may collapse,
artwork/control scale 0.85–0.9, the card sits beside the 56 dp nav pill.

### 4.5 Alternatives

- `DraggableNowPlayingButton` (experimental setting): circular artwork with a
  progress ring replaces the card; drag anywhere (clamp to screen minus
  margins); long-press haptic → drag toward close target (scale animates) to
  stop; tap opens full player; progress ring tracks playback (throttled).
- `DraggableSleepTimerOverlay`: draggable pill with circular remaining-time
  ring (`animateFloatAsState`), cycles timer on tap, drop on close target to
  cancel; drag clamped to margins; haptics GestureEnd / TextHandleMove.
- `DraggableDownloadOverlay`: floating download progress circle, draggable,
  opens Downloads.
- `BottomNavigationOverlay`: nav content slot overlay for the shell.

---

## 5. Mini player → Full player morph (the signature transition)

Implemented in `PlayerHost.kt` with `PlayerSheetMotion.kt`. A PixelMusic-style
container transform from the mini card to the full-screen player.

### 5.1 Open/close springs

| Direction | Damping | Stiffness | Visibility threshold |
|-----------|---------|-----------|----------------------|
| Open | 0.90 | 420 | 0.001 |
| Close | 0.92 | 480 | 0.001 |

Open settles 98% in ~210 ms.

### 5.2 Pre-mount

- When the player was not mounted (`expanded && current != null` becomes
  true): set `playerMounted = true`, wait **two frames** (`withFrameNanos` ×2)
  so first composition/measure lands before the spring starts, then animate
  expansion 0→1.
- On close: animate to 0, then unmount (`playerMounted = false`). While
  mounted and expansion 0 the player is invisible and does not draw.
- RN: render the full player offscreen at `opacity: 0` / `pointerEvents:none`
  one UI tick before starting the shared `progress` with `withSpring`.

### 5.3 Geometry

- `progress` `p` 0..1, read only inside style/worklet.
- Start rect = mini player card bounds in root (captured only when expansion
  is 0 so its own translation can't feed back). Fallback when no mini card
  (button mode): a zero-height strip at the bottom of the screen.
- Interpolate all four edges from start rect to full screen:
  `left = lerp(start.left, 0, p)`, `right = lerp(start.right, width, p)`,
  `top = lerp(start.top, 0, p)`, `bottom = lerp(start.bottom, height, p)`.
- Corner radius = `lerp(min(start.height/2, 28 dp + 8 dp), 0, p)` (start ≈
  28–36 dp); clip while `p < 1`.
- Container is translated to `top` and clipped with `PlayerMorphShape`
  (rounded rect between interpolated bounds). Solid card color
  `surfaceContainerHigh` is drawn behind content until fully settled (so the
  content isn't visible during the first frames).
- Content layer: `alpha = clamp((p − 0.25) / 0.75, 0, 1)` (invisible until
  25% open); `translationY = lerp(24 dp, 0, contentAlpha)` (24 dp upward
  settle).
- Morph card background: `surfaceContainerHigh`.

### 5.4 Layering and thresholds

| Element | Rule |
|---------|------|
| Scrim over app content | alpha `0.45 × p` (layer alpha, black); hidden when covered |
| Mini player | `showMiniPlayer = p < 0.45`; alpha `clamp(1 − p×2.2, 0, 1)`; translationY follows card top (`−miniCardBounds.top × p`); z-index above card when `0 < p < 0.5` or chrome docking |
| Bottom nav | `showBottomNav = p < 0.625`; alpha `clamp(1 − p×1.6)`; translationY `p × 96 dp` |
| Full player | mounted if `p > 0 || playerMounted`; alpha 0 at p=0; drawn when p>0 |
| Shell content | not drawn once `p ≥ 1 && !dragging` (prevents re-rendering feed under the opaque player) |
| Underlying tab animations | gated off when covered (ambient gate) |

### 5.5 Close / drag down

- Full player swipe-down dismisses (see §6.3); on release past threshold
  `expanded = false` and the same morph runs in reverse (close spring).
- While dragging the player down, `contentCovered` is false so content behind
  becomes visible; scrim returns with p.
- Reduce motion: snap open/close (no spring) but keep the same states.

RN implementation: one `progress` shared value (`useSharedValue`), a
`useAnimatedStyle` on the root with `transform`/`borderRadius`/`overflow`
and two styles for mini and player content. Capture mini card bounds with
`onLayout`/`measureInWindow`. Animation: `withSpring(1, { dampingRatio: 0.9,
stiffness: 420 })`. This is the place to use React Native's native stack
`presentation: 'transparentModal'` or a root overlay.

---

## 6. Full player (Now Playing)

`FullPlayer.kt` (2,479 lines), `FullPlayerLandscape.kt`,
`FullPlayerBlurEffects.kt`.

### 6.1 Tabs and tab transition

- `FullPlayerTab`: `NOW_PLAYING`, `LYRICS`, `QUEUE`.
- Tab content uses `AnimatedContent` with horizontal slide based on target
  position/direction (plus fade); the header title crossfades between
  "Now playing", "Lyrics", "Playing queue".
- Header actions: expand/collapse chevron (or back arrow when not on Now
  Playing), lyrics button, queue button, more/overflow menu.
- Swipe vertically between Now Playing and Queue (`swipeThreshold = 88 dp`):
  swipe up on Now Playing → Queue; swipe down on Queue → Now Playing; swipe
  down on Now Playing → dismiss player.
- Tabs can also be changed from bottom nav buttons/capsule; the active tab
  state resets to NOW_PLAYING on track change or open.

### 6.2 Now Playing content

Top to bottom:

1. **Background** — chosen style (`fluid`, `static_blur`, `monet_dynamic`,
   `solid`, `monet_colors`). Colors animate between tracks (700 ms
   `animateColorAsState` for ambient color; static hero crossfades 350 ms).
   Fluid background: rotating/swirling artwork shader with optional beat sync;
   pausing holds rotation; battery-friendly path.
2. **Header** — back/minimize, "Now playing" label, actions (lyrics, queue,
   overflow menu: lyrics options, sleep timer, audio controls, equalizer,
   AutoEq, signal path, track details, share, etc.).
3. **Hero** — album artwork:
   - Full-bleed option; static hero with 42% bottom fade gradient; 350 ms
     crossfade on track change.
   - `artworkPlayingScale` animates 1→~1.03 while playing (spring).
   - Swipe left/right on artwork: previous/next (drag with rotation
     `shownArtworkX / 80` degrees, threshold 88 dp, snaps back with
     `spatialDefault`); horizontal drag also tilts artwork.
   - Tap/drag handling: double-tap center = like (full like animation);
     double-tap left/right edge = seek back/forward (edge zones);
     single-tap toggles controls visibility? (controls hide/show logic).
   - Canvas artwork / synced video replaces the artwork when active.
4. **Like + title row** — song title (20 sp bold, wraps with `FlowRow` for
   artist credits), like button (with animation), audio quality badge
   (Apple Music–style), explicit badge, video/canvas pill toggles.
5. **Mini lyrics** (optional) — current lyric line above the title, animated
   vertical slide; see §7.4.
6. **Seek bar** — `PlayerProgressSlider` with seekbar style (default/wavy/
   waveform), time row with tap-to-toggle elapsed/total pill (§8).
7. **Transport controls** — design variant (classic/orbit/mosaic/focus/
   gallery): shuffle, previous, play/pause, next, repeat; press scales
   (0.88 for skip, pulse 1.07 for play), nudges (previous −10 dp? next +10 dp
   spring back), haptics.
8. **Utility row** — lyrics, queue, canvas/video, cast, sleep timer, share,
   download, more; glass icon buttons.
9. **Mini player replacement / bottom inset** — safe area padding.

Overlay sheets from the player: `QueuePanel` (tab), `Lyrics` tab,
`AudioControlsSheet`, equalizer, AutoEq, `SignalPathDialog`,
`TrackContextMenuSheet`, `TrackDetailsSheet`, `AddToPlaylistDialog`,
`LyricsOffsetDialog`, `LyricsSizeDialog`, `LyricsStyleDialog`,
`LyricsSourceDialog`, `SyncedVideoDialog`, `AutoMixPopup`, `ShareSheet`
(lyric share / wrapped share), `SleepTimer`.

### 6.3 Drag & swipe gestures

- Vertical swipe on player (`playerVerticalSwipe`): drag accumulates Y
  (dismissOffset); on release:
  - on Queue, swipe down > 88 dp → NOW_PLAYING;
  - on Now Playing, swipe up (negative) > 88 dp → QUEUE;
  - on Now Playing, swipe down > 88 dp → close (`onCollapse`/dismiss);
  - else spring offset back to 0 (`spatialSpring`).
- While dragging down, `isPlayerDragging` true (content stays visible under).
- Artwork horizontal drag: follow finger (artworkOffset snap), on release
  past 88 dp call next/previous; else animate back with `spatialDefault`.
- Queue tab vertical pull-down also switches back to Now Playing.
- `ChromeCollapse`/`rememberChromeCollapseState` is tied to the shell, not the
  player.

### 6.4 Background transitions

- `ambientColor` animates 700 ms; `solidSurface` / `monetColorsSurface`
  animate via color tweens; hero alpha and lyrics artwork blur animate via
  float springs (`lyricsArtBlur` 0→1 when player lyrics active).
- Two-layer artwork crossfade (current + previous) over 350 ms.
- No full-screen blur animation in RN without a pre-blurred image; use
  opacity crossfade between blurred assets or pre-blur on the UI thread via
  Skia.

### 6.5 Landscape

`FullPlayerLandscape`: two-pane layout — artwork pane left (snapped / drag
between tracks), controls + lyrics pane right; `FullscreenLandscapeVideoStage`
for fullscreen video. Animations mirror portrait (springs, crossfades).

### 6.6 Like button & animation

- Button: heart icon; press scale spring (0.92→1); on like, icon fills with
  `PlayerLikedColor` and plays a pop (`scale` from 0.8 → 1 with
  `spatialSlow`); unlike triggers a small exit motion.
- Full animation (`PlayerLikeAnimation.kt`): a heart path splits into two
  halves (fracture 0.055 s after 0.18 s anticipation) and bursts up to 84
  particles per half with a physics sim (gravity, drag, lifetime max 1.65 s,
  global fade near end); particles are tinted from the heart color; runs up
  to ~1.65 s then cleans up. Haptics Confirm. Disabled by reduce motion
  (uses `rememberPlayerReduceMotion`), and gated by ambient visibility.
- Double-tap center of artwork triggers like; double-tap edge skips ±; pause
  button has a "like" pause target easter egg? (targets in `PlayerLikeMotion`:
  artwork, button, pauseTarget, nextTarget; used by the particle flight).
- RN: either port with Skia (preferred — GPU, deterministic) or simplify to
  a heart pop + short confetti with Reanimated + Skia particles. Keep under
  1.65 s and never block input.

### 6.7 Transport controls detail (`ExpressiveTransportControls`)

- Previous/next: 52 dp glass circles; press scale → 0.88 (`spatialSpring`);
  icon nudges: next moves +10 dp then springs to 0 (`spatialFast`), previous
  moves −10 dp? (`prevNudge` similarly springs back with `spatialFast` text
  states show `player_next`, etc.).
- Play/pause: 64–72 dp primary shape; press scale 0.96; on click snaps
  `playPulse` to 1.07 then springs to 1 (`damping 0.5, stiffness 420`); icon
  crossfades via `AnimatedContent`; haptic ContextClick.
- Shuffle/repeat: icon buttons (44 dp), state color = primary, tiny active
  dot/indicator; no looping.
- Haptics: ContextClick on every control.

### 6.8 Player utility sheets (shared behavior)

All bottom sheets use `ModalBottomSheet`-style: scrim black 0.52, drag
handle, max width 640 dp, spring open, drag-to-dismiss. RN: Expo Router modal
or `@gorhom/bottom-sheet` (verify SDK 58 compatibility) with the same spring /
scrim / radius tokens. See §10.

---

## 7. Lyrics

### 7.1 Styles (`LyricsStyle`)

| id | Name | Look |
|----|------|------|
| `default` | **Wave** | Letter-level wave highlight, lift, glow |
| `flow` | **Flow** | Softer flowing highlight |
| `halo` | **Halo** | Glow halo around active line/words |
| `old` | **Old** | Legacy typography style |

Style lives in `LyricsThemeSpec` (font families, weights, sizes, tracking,
glow radius, wave depth, accent colors, blur). Every style reads the same
`LYRIC_*` constants:

- Active line anchored **18% from viewport top** (`LYRIC_ANCHOR_FRACTION`).
- Line gap 20 dp; stanza gap 40 dp.
- Backing vocals shifted 7.5 dp, emphasis 0.78.
- Duet staging: one voice per side at 75% width; unison rows 85%.
- Idle row text alpha 0.85; Wave unsung ink base alpha 0.30.
- Letter lift 2.5 dp.
- Interlude dots slot height 44 dp.
- Glow radius 9 dp, glow alpha 0.5.
- Top/bottom fading edge masks: 36 dp top, 110 dp bottom (hardware offscreen
  alpha gradient).

### 7.2 Karaoke animation

- `ModernLyricsKaraokeCanvas` + `LyricsLetterWave`:
  - Vocals are split into words/letters (syllables for word-synced sources),
    each glyph cached with a layout envelope.
  - A per-glyph activation runs as the playback clock crosses the word's
    `startTime`→`endTime`: fill sweep, vertical lift (≤2.5 dp), glow (blur)
    around the active glyphs. Glow is drawn only while active; idle rows draw
    no blur.
  - Blur is only enabled on capable devices (Android 12+ / BlurEffect when
    shadowRadius > 0); fallback is text shadow.
  - Supports non-Latin scripts (detects CJK etc. and switches to per-glyph
    reveal without letter spacing issues).
  - Word fill is driven by the lyric clock (position + sync offset), which
    runs on a frame loop only while lyrics are visible and playing
    (`LyricsPlaybackClock`, pauses when backgrounded/reduce motion).
- Line transition (`LyricsLineTransition`): next-row preview starts up to
  420 ms before its timestamp (half the gap to the previous line, min 1 ms),
  eased with smoothstep (`p²(3−2p)`); equal timestamps collapse to one
  transition destination.
- Follow scroll: `LYRIC_EASE = cubic-bezier(0.41, 0, 0.12, 0.99)` (quick
  departure, soft landing), active row scale 1→smaller for idle rows.
- Sub-line (translation/romanization) reveal: open 460 ms, close 260 ms
  (clipped vertical reveal); only one of Original / Romanized / Translated
  shows (`LyricsDisplayMode`).
- Tap any lyric line to seek to its `startTime` (haptic); long/drag scroll
  pauses auto-follow, resumes after idle.
- Interlude: three animated dots (only while playing/visible).

### 7.3 Lyrics tab & controls

- `ModernLyricsView` hosts the synced list, plain lyrics view, empty/not
  found state, error state, source picker, offset, size, style, options
  menu, alignment (auto/centered), sync offset.
- `ModernLyricsControls`: seek bar + seek time pill, playback buttons,
  lyrics source/style/size/offset actions.
- Lyrics options menu rows: style, source, text size, sync offset, alignment,
  translation/romanization toggles.
- `LyricsAmbientBackdrop`: subtle blurred artwork/ambient glow behind lyrics
  (animated color crossfade; skips loops when reduced motion).
- `LyricsSignature`: branding/"not found" illustration with wordmark,
  equalizer bars (gated loop), loading line.
- `PlayerLyrics` / "Player Lyrics": inline lyrics strip inside the Now
  Playing tab with its own glass button to jump to the full Lyrics tab or set
  offset; hides/shows with tab changes.

### 7.4 Mini lyrics (Now Playing inline)

`NowPlayingMiniLyrics`:
- Shows the active synced line above the title when the setting is on.
- Line changes: vertical slide + fade — enter `slideInVertically(effectsSlow)
  { it / 4 }`, exit `slideOutVertically(effectsDefault) { -it / 4 }` with
  direction flip; ~250 ms spring.
- Uses the same lyric clock + stage builder; pauses off-window; hold last
  line briefly on gaps; tap to toggle? (opens full lyrics via PlayerLyrics).
- Glow shadow on the current line (0.4 alpha).

### 7.5 Plain lyrics / not found

- `ModernPlainLyricsView`: scrollable plain text with chapter gaps; same
  edges fade.
- Empty/not found: `LyricsSignatureNotFound` / `ModernEmptyLyricsView` with
  retry and source actions.

---

## 8. Seek bar and time display

`PlayerSeekBar.kt` (967 lines).

### 8.1 Styles (`SeekbarStyle`)

| id | Look |
|----|------|
| `default` | iOS-style 5 dp capsule track with a round knob; active accent fill; buffered/secondary hint; haptic ticks |
| `wavy` | Wavy active track (`WavyProgressTrack`) |
| `waveform` | Waveform amplitude bars with progress (`WaveformSlider`) |

Scrubbing:
- Touch/drag on the 44–48 dp hit area; knob scales up while scrubbing.
- Haptic ticks throttled (`rememberScrubHaptics`): SegmentTick /
  SegmentFrequentTick; TextHandleMove on drag ticks.
- Progress updates throttled: refresh at most every 1 s, or sooner when the
  change is > 2% (`rememberThrottledProgress`) so the UI doesn't recompose at
  60 fps from the player clock.
- While scrubbing, the displayed position follows the finger; seeks are
  committed on release (or continuously for waveform), and the value springs
  back if release is cancelled.
- Color safety: accent color is lightened with
  `ensureLuminousForDarkBackground(0.38)` on dark backgrounds.

### 8.2 Time labels (new in 3.4.3)

- Left: elapsed time. Right: **total duration** by default.
- **Tap the time pill** toggles right label between total duration and
  **−remaining** (e.g. `3:21` ↔ `−1:12`).
- `seekTimeLabels(positionMs, durationMs, showRemaining)` clamps position to
  duration, returns `--:--` for unknown duration, formats hours as `1:02:03`,
  negative sign for remaining (`−`).
- `SeekTimePill` is a 44 dp touch target around the right label; text style
  is the primary style with `tnum`; tabular digits; toggle uses
  `AnimatedContent`: incoming `fadeIn(150) + slideInVertically(180) { it/2 }`,
  outgoing `fadeOut(120) + slideOutVertically(160) { -it/2 }`.
- Accessibility labels: `player_time_elapsed` / `player_time_remaining`
  strings; content description states current mode and that tapping toggles.
- Placement: below the seek bar, `SeekTimeRow` spreads them across the width;
  on the compact lyrics controls the same pill is used.

### 8.3 Waveform

`WaveformSlider` / `WaveformSlider.kt`: horizontal drag updates value; bars
scale by amplitude; progress bar color accent; pointer input detected
horizontally. Compute amplitudes once per track (cache) on a background
thread; render bars with Skia or pre-rendered view lines.

---

## 9. Queue panel

`QueuePanel.kt`.

- Header: "Up next" title, shuffle/repeat state, clear-queue button
  (`ClearAll`) with confirm, lock? (queue locking exists: `isQueueLocked`
  disables removal).
- Now-playing row highlighted at top; upcoming rows with numbers
  (`queueDisplayNumbers` respects shuffle order); history above? (sections:
  current + up next + history).
- **Drag to reorder**: long-press drag handle (or drag row) raises the row,
  computes target index from center Y, shifts siblings; on drop, reorders
  (`player.moveQueueItem`); haptic; item translation via `translationY`
  without recomposition; abort drag if queue changes underneath.
- **Swipe to dismiss**:
  - Swipe **end→start (left)** removes the item; shows notice
    `"Title" removed · Undo` for a few seconds; Undo re-inserts at original
    index.
  - Swipe **start→end (right)** queues/adds to playlist? (Contextual: adds to
    playlists — creates notice `Added to <playlist>` / `Already in <playlist>`).
  - Swipe disabled while dragging.
- Rows grouped like iOS inset lists (`groupShape(position)`).
- Queue is saved across app restarts (persistent queue setting/behavior).
- Row tap plays that track immediately (and moves it to current).
- RN: FlashList + Reanimated `useAnimatedReaction` / Gesture Handler
  `Gesture.Pan` with `runOnJS` for mutations; swipeable rows (Reanimated
  Swipeable) + drag reorder. If complex in FlashList, use a dedicated
  `ReorderableList` or limit reorder to a drag handle.

---

## 10. Sheets, dialogs, menus and overlays

Android uses Material 3 `ModalBottomSheet` / Material AlertDialog / custom
sheets. Standard specs:

- **Bottom sheet**: scrim `#000` at 0.52; drag handle; rounded top corners
  (28 dp); max width 640 dp; spring open; drag-to-dismiss with velocity;
  content padding 16–20 dp; duration 300 ms standard.
- `ExpressiveModalSheet` wraps this; selection sheets (`ExpressiveSelectionSheet`)
  show segmented groups with animated selection indicator (sliding pill).
- **Dialogs**: Material alert style, radius 28 dp, title 22 sp, body 14 sp,
  action row right-aligned text buttons; fade + scale in (standard M3 ~200 ms).
- **Context menu (`TrackContextMenuSheet`)** and classic variant: two designs
  (Settings > Legacy track menu). Redesigned = Start Mix card, quick actions
  grid (like, download, queue, playlist, share), action rows; classic =
  list rows. Opens as bottom sheet; item press scale; selected toggle
  animations (e.g. like heart).
- **Track details sheet**: stats cards, metadata rows, credits.
- **Add to playlist dialog**: search field, list of playlists with checkmarks,
  create-new row; duplicates marked; selection haptic.
- **Audio controls sheet**: volume slider, speed/pitch sliders (0.25×–?,
  reverb?), EQ/AutoEq entry, haptics controls, output/loudness. Sliders use
  haptic ticks and animate knob/scale.
- **Equalizer sheet**: curve graph (Skia) animate to new curve, band sliders,
  presets; AutoEq screen with target/filter list and response chart.
- **Share lyric card**: preview + share intent; fade-in preview.
- **Sleep timer**: presets (e.g. 5/15/30/45/60 min, end of track), or the
  draggable overlay countdown.
- **Queue notices**: bottom popup pill with text + Undo/Change action,
  auto-dismiss ~4 s; enter slide/fade from bottom.
- **Snackbar**: `MiniPlayerAwareSnackbarHost` positions above mini player
  using clearance local; standard M3 snackbar.
- **Support prompt**: `SupportPromptHost` periodically shows a support card
  with artwork; animated appearance, dismissible, respects eligibility.
- **Update dialog**: `AppUpdateDialog` shows version/changelog, download
  action, progress; fade/scale.
- **Recognition sheet**: `MusicRecognitionButton` + `RecognitionSheet` with
  pulsing mic ring (infinite loop gated by visibility), listening state
  waveform, result card.
- **Jam sheets/screen**: Listen Together room UI; host controls; chat with
  reply quotes, reactions, station list, cooldown; animated sheet.
- **Selection bottom sheets**: lyrics source, translation language, haptics
  mode, etc. — same pattern.

---

## 11. Track rows and lists

- `ExpressiveGroup` / `ExpressiveGroupTrackRow`: 56 dp rows, 36 dp icon
  badge, press scale 0.98? (group press scale spring), ripple; grouped 18/4
  dp corners, 2 dp gap.
- Swipe-to-queue on feed/list rows (`SwipeToQueue.kt`): swipe **right** only;
  background fills primary; triggers at **22%** of width (haptic Confirm when
  armed); clamps at 40% width; on release armed → `queueAfterCurrent` + toast
  "Added to queue"; track content translates with finger; springs back to 0
  on release; leftward drags are left to parent pagers.
- Track context actions: long-press opens context menu sheet (haptic
  LongPress); three-dot opens same.
- Track row variants: `NativeTrackRow` (playlist detail, draggable?),
  `FeedMediaRow`, `LocalTrackListRow`, `PodcastEpisodeRow`, `Shelf*Card`
  variants. All share 1-line title / 1-line subtitle truncation.
- Pull-to-refresh on Feed and Home: M3 `PullToRefreshBox` indicator; content
  stays during refresh; indicator transforms with pull distance.
- Shimmer skeletons: `rememberShimmerPulse` infinite transition translating a
  gradient across placeholder shapes; **only while loading and visible**;
  stop on reduce motion (use static placeholder).

---

## 12. Per-screen motion summary

| Screen / area | Animations |
|---------------|-----------|
| Splash / Launch brand | `LaunchBrandHost` logo fade/scale intro; brand visible state; splash screen holds until app ready (RN: `expo-splash-screen` preventAutoHide until fonts + stored state hydrate) |
| Login | Gentle fade/scale content on entry; buttons press scale; no looping |
| Feed | Pull-to-refresh; skeleton shimmer while loading; section entrance? (list is static once loaded); card press scale/ripple; Spotify-like chips; Spotlight pager auto/scroll; swipe-to-queue row; context menu sheet |
| Home / Stats | Collapsing stats header (scroll progress drives header height, avatar/name crossfade into compact bar, spring); stats numbers count up with low-stiffness spring (recompose only when integer changes); `StatsCard` fadeIn + expandVertically 400 ms; podium cards press |
| Playlists | Segmented filter pills (raised pill, color/background transitions via animateColorAsState); grid/list toggle; FAB? press; hero cards; local hub tabs; sort menu; list item press |
| Search | Search field focus ring animation; suggestion list; filter pills; AnimatedVisibility for recently-searched; result rows |
| Discover | Skeleton shimmer; cards fade in; pull-to-refresh? |
| Genres | Bar rows animate width (chart bars); period dropdown; detail sheet |
| Moods | Mosaic tiles press scale; tile colors; category screen slides |
| Stats screen | Bar chart animates progress (Animatable), donut concentration chart animates, hourly rhythm chart; count tiles; expandable rows |
| Artist / Album | Collapsing header (art spray/blur), tab transitions? (sections), play button press |
| Podcasts | Shelf rows; show header; episode progress bar |
| Jam | Sheets, room updates, chat list animations, reactions, host buttons |
| Wrapped | See §13 |
| Settings | Search field, toggles animate thumb/color, group press scale, section expand?; dialog/appearance previews animate; accent preset tiles; Equalizer curve; AutoEq graph; download progress bars |
| Player | See §4–§9 |
| Dialogs/sheets | Standard sheet/dialog motion (§10) |
| App update / support / recognition | Appear transitions, pulsing mic loop, download progress |

---

## 13. Wrapped (story)

`WrappedScreen.kt`, `WrappedStoryController.kt`, `slides/*`, `components/*`,
`animation/WrappedMotionSpec.kt`.

- 10 slides + intro (`INTRO_INDEX = -1`), durations (ms):
  1. Opening — 8000
  2. Listening Time — 8000
  3. Most Played Song — 8000
  4. Top Five Songs — 8000
  5. Top Artist — 8000
  6. Top Five Artists — 8000
  7. Listening Habits — 8000
  8. Listening Archetype — 9000
  9. Glass Archive — 9000
  10. The Final Verdict — 9000
  (durations include each card's entrance reveal).
- **State machine** (`WrappedStoryStateMachine`): deterministic tick(deltaMs),
  pause reasons (HOLD, LIFECYCLE, OVERLAY), tap right/left, swipe next/prev,
  select segment, replay, generation IDs reject stale events. Tap left on
  first slide restarts the opening; hold pauses after 220 ms
  (`HOLD_THRESHOLD_MS`); backgrounding pauses via LIFECYCLE.
- **Transitions**:
  - Slide change: `AnimatedContent` horizontal slide + fade, direction-aware;
    slide transition 280 ms with `SlideNavEase` (0.2, 0, 0, 1); entrance
    motion uses `EditorialEaseOut` (0.16, 1, 0.3, 1) and `EditorialSettleEase`
    (0.22, 1, 0.36, 1).
  - Intro: logo scale 0.005→1 with alpha 0→1 over 520 ms, indicator alpha
    380 ms; intro mark/title reveal.
  - Slide-specific entrances: staggered title, artwork spotlight,
    `RollingNumber` odometer count-ups, ranking rows slide, pill/badge pops,
    mesh backdrop drift.
  - Ambient loops (mesh, glows) run only when `ambientAnimated` (entrance
    enabled AND app resumed). Reduce motion disables both independently.
  - Progress segments at top: per-slide 8/9 s progress bars, tappable;
    completed slides filled.
  - Footer nav: prev/next buttons, close, share; header: close + progress.
  - Final verdict: character portrait, archetype; share card export.
  - Soundtrack: `WrappedSoundtrack` plays audio cues per slide (uses the
    playback engine; RN: expo-audio); stops on close/pause.
  - Haptics: on slide change (SegmentTick) and holds.
  - Shared element-ish artwork color extraction per slide
    (`rememberSlidePalette`) drives `WrappedTheme` palette animation.
- **Visual notes**: editorial typography (display scale), oversized serif/
  sans mixes per card, gradient mesh backgrounds, 3D-ish cards, confetti/
  cookie/flower/burst shape badges; share cards for stories.

RN: implement with Reanimated + Gesture Handler (tap zones left/right, hold
to pause, horizontal swipe). Use Skia for mesh gradients and rolling numbers.
Keep the timed state machine in a store, drive ticks with
`useFrameCallback`/requestAnimationFrame only while screen mounted & active.

---

## 14. Ambient / looping animations register

Every infinite animation in the app, and its gate:

| Loop | Where | Gate / rule |
|------|-------|-------------|
| Mini player wave bars | `PlayingWaveBars` | Only while playing, mini visible, ambient active; absent in reduced motion |
| Shimmer skeletons | Feed/discover/playlist loading | Only while loading and visible; static placeholder if reduced motion |
| Recognition mic pulse | `PulsingMic` | Only while listening sheet open/visible |
| Lyrics interlude dots | `InstrumentalBreakItem` | Only while playing and lyrics visible |
| Wrapped mesh/glow/rolling | Wrapped slides | Only when ambientAnimated (resumed + animations on) |
| Fluid artwork background | Full player background | Pauses when player closed/backgrounded; battery gate; beat sync optional; static fallback |
| Signature equalizer bars | `LyricsSignature` | Gated ambient; stop when not visible |
| Marquee titles | Mini player / player title | **One pass only** (not infinite) while playing; stops when paused/hidden |
| Progress ring animations | Draggable overlays | Only when visible; driven by playback events, not a loop |
| Now Playing pulse / dots | removed in v3.4.1 | Do not reintroduce |

Rule: implement an `AmbientGate` (React context / store) that is false when
(a) screen is covered by a pushed route or player, (b) app state is not
`active`, (c) reduced motion is on. All loop components read it and render
static states when false.

---

## 15. Haptic and gesture feedback summary

| Gesture | Haptic | Action |
|---------|--------|--------|
| Button/row/chip tap | ContextClick / Light | Trigger with press scale (0.96–0.98) |
| Long press / drag start | LongPress / Medium | Open context menu, start queue drag, start floating overlay drag |
| Swipe-to-queue armed (22%) | Confirm / Success | Row queues track on release |
| Mini player swipe threshold | GestureEnd / Medium | Dismiss / next / previous / expand |
| Player dismiss threshold | GestureEnd / Medium | Close player |
| Queue swipe remove | Confirm / Light (then Undo available) | Remove item |
| Seek scrub | SegmentTick / selection (throttled) | Scrub preview; commit on release |
| Slider drag (volume/speed) | TextHandleMove / selection | Continuous value |
| Toggle switch | ToggleOn / ToggleOff | Switch state |
| Like | Confirm / Success | Like + pop/particle animation |
| Segmented control | SegmentTick / selection | Change selection with sliding pill |
| Time label toggle | ContextClick / Light | Elapsed ↔ remaining |
| Sleep timer drag over close | GestureEnd | Cancel/cycle |
| Recognition state change | Confirm | Start/stop listening |

Prefer `expo-haptics`: `impactAsync(Light|Medium|Heavy)`,
`selectionAsync()`, `notificationAsync(Success|Warning|Error)`. Gate all
through the haptics setting.

---

## 16. RN motion implementation rules

1. All continuous/gesture animations live in worklets
   (`react-native-reanimated`). Never `setState` on scroll/gesture frames.
2. Use `withSpring` with `dampingRatio` + `stiffness` from `motion.tokens.ts`
   (verify Reanimated 4 config names in SDK 58 docs). Use `withTiming` +
   `Easing.bezier` for the Wrapped bezier curves and fades.
3. Layout animations (`entering`/`exiting`/`layout`) only for discrete
   changes (list mount, skeleton swap, chips). Not during scroll.
4. Use `useAnimatedScrollHandler` + shared values for collapsing headers,
   nav collapse, hide-on-scroll.
5. Gestures: `Gesture.Pan()` with `activeOffsetX/Y`, `failOffset`, velocity
   checks; run JS mutations with `runOnJS` only at end (or throttled).
6. Lists: FlashList with stable keys, `getItemType`, `estimatedItemSize`,
   `overrideItemLayout`; never inline anonymous components as items; memoize
   row components.
7. Images: `expo-image` with `recyclingKey`, `cachePolicy="memory-disk"`,
   `transition={350}` for hero crossfade, `placeholder` blurhash, and
   `priority`/`prefetch` for next track.
8. Use React Compiler (already enabled) plus manual `React.memo` on pure
   list rows; select Zustand state with narrow selectors (`useStore(s => s.x)`)
   and `useShallow` for objects.
9. One Reanimated `SharedValue` per animation source; derived values via
   `useDerivedValue`, not JS state.
10. Reduced motion hook: `useReducedMotion()` from Reanimated already respects
    the system flag; combine with our `AmbientGate`.
11. Test animations on a low/mid Android device (or release build) and on
    iOS; use the Flashlight / Reanimated performance monitor; assert no
    dropped frames during open/close, scroll, lyrics, and Wrapped.
12. Anything heavier than one blur pass on Android needs a cached/pre-blurred
    alternative.
