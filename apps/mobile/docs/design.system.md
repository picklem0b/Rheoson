# 01 — Design System

Everything visual comes from this file. Build these as `src/theme/*` tokens
and primitives **before** any screen.

Android reference files (relative to
`apps/android/app/src/main/java/com/rheoson/app/`):

- `ui/theme/Type.kt` — Figtree type scale, lyric weights, bold boost
- `ui/theme/Theme.kt` — theme wrapper, density fitting, haptics gate
- `ui/theme/Shape.kt` — radii, squircle helpers
- `ui/theme/Md3SchemeBuilder.kt` — dynamic color scheme builder
- `ui/theme/LiquidGlass.kt` — glass recipes, glass capability gate
- `ui/common/ExpressiveMotion.kt` — motion tokens
- `ui/common/IosSegmentedControl.kt` — iOS-style segmented controls
- `ui/feed/cards/CardTokens.kt` — feed card dimensions
- `ui/player/ModernLyricsConstants.kt` — lyric layout tokens
- `ui/wrapped/theme/WrappedTheme.kt`, `WrappedTypography.kt` — Wrapped theme

---

## 1. Brand and color

### 1.1 Brand

- Logo color: **Rheoson pink `#FF1477`** (signature dark primary).
- Default manual accent: `#FF1477` (light accent `#FF7FB0`).
- App name: **Rheoson**. Never show the old LastWave name.
- Tone: dark, calm, music-first. Covers are the hero; chrome is quiet.

### 1.2 Theme modes

There is no visible `system` theme option. On first launch the app reads the
OS scheme and selects the matching mode automatically.

- OS light → **Rheoson Signature Light** (`light`).
- OS dark → **Rheoson Signature Dark** (`dark`).
- `blueCity` → **Blue City** (cool light blue scheme).
- `darkAmber` → **Dark Amber** (warm dark amber scheme).
- Plus an **AMOLED** toggle for true black surfaces in dark mode.
- Theme, AMOLED, and haptic choices persist in `rheoson.settings.v1`
  (`expo-sqlite/kv-store`) and are restored in the root splash gate.

### 1.3 Accent modes

- `manual` — user picks an accent hex (presets grid + custom hex + saved
  presets). Exits dynamic/monochrome.
- `dynamic` (default when no manual pick) — Material You / system wallpaper
  color on Android 12+; on iOS this must be derived from artwork/wallpaper
  fallback (see §1.6).
- `monochrome` — pure grayscale (seed `#777777`).
- **Artwork accent** — while a song is playing, the cover's dominant hue is
  blended (40%) into the app scheme. Can be disabled in settings. This is why
  the UI color "breathes" with the music.

### 1.4 Core neutral tokens (dark, non-AMOLED)

From `Md3SchemeBuilder.kt`:

| Token | Hex | Use |
|-------|-----|-----|
| background / surface / surfaceDim | `#0C0C0E` | App background in dark |
| surfaceContainerLowest | `#070709` | Deepest inset |
| surfaceContainerLow | `#111113` | Low cards |
| surfaceContainer | `#161619` | Default card |
| surfaceContainerHigh | `#1C1C20` | Elevated card, mini player card, sheets |
| surfaceContainerHighest | `#232328` | Menu rows, toggles track |
| surfaceVariant | `#1E1E23` | Chips, secondary surfaces |
| surfaceBright | `#2A2A30` | Selected segmented pill (dark) |
| outline | dynamic tonal | Hairlines, borders |
| outlineVariant | dynamic tonal | Group dividers |

AMOLED overrides (`applyAmoledTheme`): background/surface/surfaceDim =
`#000000`; containers are `lerp(container, black, f)` with
`Low 0.72, Container 0.56, High 0.40, Highest 0.25, Variant 0.50, Bright 0.40`.
Also available as static tokens `#070707`, `#0D0D0D`, `#141414`, `#1A1A1A`,
`#222222`.

Rheoson Signature dark (brand scheme, `buildRheosonDarkScheme`):

| Token | Hex |
|-------|-----|
| primary | `#FF1477` |
| onPrimary | `#FFFFFF` |
| primaryContainer | `#5C0F33` |
| onPrimaryContainer | `#FFD8E6` |
| secondary | `#FF7FB0` |
| onSecondary | `#3A0018` |
| secondaryContainer | `#5A1236` |
| tertiary | `#FFB0C8` |
| background (non-AMOLED) | `#09070C` |
| surface (non-AMOLED) | `#0D0A10` |
| surfaceContainer | `#120C16` |
| surfaceContainerHigh | `#1B131F` |
| surfaceContainerHighest | `#231A28` |
| onSurface | `#F5E9EF` |
| onSurfaceVariant | `#D3BCC8` |
| outline | `#9C8792` |
| outlineVariant | `#4D3A45` |

Rheoson Signature light:

| Token | Hex |
|-------|-----|
| primary | `#B0004F` |
| onPrimary | `#FFFFFF` |
| primaryContainer | `#FFD9E4` |
| onPrimaryContainer | `#3E0018` |
| background / surface | `#FFF7F9` |
| surfaceContainer | `#F9EBF0` |
| surfaceContainerHigh | `#F3E3E9` |
| surfaceContainerHighest | `#EDDCE2` |
| onSurface | `#1E0F16` |
| onSurfaceVariant | `#55404A` |
| outline | `#88707B` |
| outlineVariant | `#DCC4CD` |

### 1.5 Scheme generation rules (for dynamic color)

The Android builder uses Material's `SchemeTonalSpot` and then clamps:

1. Parse seed hex (fallback `#E03030`).
2. If the seed is achromatic (HSL saturation `< 0.1`), build a neutral scheme
   with chroma 0 (no red hue from gray).
3. Else: `SchemeTonalSpot(Hct.fromInt(seed), isDark, contrast 0)`; primary
   palette chroma clamped to **16–48** (muted, elegant, never neon).
4. In dark mode, all surface tokens are replaced with the obsidian table
   above (except "legacy colors" mode, which uses MDC tokens).
5. AMOLED blends containers toward black (fractions above).
6. Light mode uses MDC tokens (except Signature light).
7. Contrast helper: WCAG luminance ratio; tests assert ≥ 4.5 for body pairs.

RN: implement with a small color library (`culori`/`material-color-utilities`
or `@breeffy/hct` — verify package health). Keep the same rules. On Android 12+
you can use `@expo/ui` dynamic color if it exposes Material You; otherwise
compute HCT from wallpaper/artwork in JS (or precompute from artwork on the
server/backend).

### 1.6 Now Playing color treatments

From `SettingsPreferences.kt` and `FullPlayer.kt`:

**Background styles (`NowPlayingBackgroundStyle`)** — P1 setting:

| id | Name | Behavior |
|----|------|----------|
| `fluid` | Fluid Artwork (default) | Animated swirling artwork colors (AGSL shader in Android: 4 art regions, twist, saturation +0.??). RN: Skia mesh gradient / blurred artwork slowly drifting. |
| `static_blur` | Blurred Artwork | Static blurred cover with ambient glow; 350 ms crossfade between tracks |
| `monet_dynamic` | Monet Dynamic Color | Material You gradient backdrop |
| `solid` | Solid Surface | Artwork-derived Monet surface |
| `monet_colors` | Monet Colors | Dark Material You tonal colors |

**Monet source (`NowPlayingMonetMode`):** `artwork` (default, adapts per
cover), `wallpaper` (system wallpaper palette), `custom` (generated from a
user-picked color).

**Design variants (`NowPlayingDesign`)** — the transport button shapes:

| id | Name | Transport style |
|----|------|-----------------|
| `classic` (default) | Classic | Wide play button, round skip buttons |
| `orbit` | Orbit | Circular playback buttons, bold center |
| `mosaic` | Mosaic | Asymmetric rounded buttons |
| `focus` | Focus | Compact tonal buttons |
| `gallery` | Gallery | Soft square buttons |

**Settings flags that affect the player**: rotating background, fluid beat
sync (pulse to beat), mini lyrics, mini player timeline, monet mode/color,
seekbar style, liquid glass for videos & Canvas.

### 1.7 Status colors

Never use raw Tailwind palette colors. Define semantic tokens:

- `danger` / `dangerContainer` / `onDanger` — ditching errors, destructive
  actions (`#BA1A1A` light, `#FFB4AB` dark from MDC error roles).
- `success` / `successContainer` — downloads complete, synced.
- `warning` / `warningContainer` — restricted battery, retries.
- `info` / `infoContainer` — tips, quality badges.
- Use MDC error roles for the error family and derive success/warning from
  tonal palettes so they match the active accent's chroma.

### 1.8 Contrast and readability rules

- Body text on background ≥ 4.5:1. Large titles ≥ 3:1.
- Secondary text = `onSurfaceVariant` (not a raw alpha unless on artwork).
- Text over artwork needs a scrim (`0.18–0.56` dark/white scrim token).
- `ensureLuminousForDarkBackground(min 0.38)` exists in `PlayerSeekBar.kt`
  for accent colors on dark artwork backgrounds: port this helper.
- Never use pure `#FFF` at full alpha for large surfaces in dark mode.

---

## 2. Typography

### 2.1 Typeface

- **Figtree** variable font (SIL OFL, bundled at `res/font/figtree.ttf`,
  ~64 KB, single `wght` axis 300–900). It replaced the 4 MB Google Sans Flex.
- Chosen because it carries Spotify's Circular/Mix feel: geometric, round,
  confident bold titles, tight tracking.
- RN: bundle `assets/fonts/figtree.ttf` via `expo-font` runtime loading
  (`useFonts` in the root layout); license at
  `assets/fonts/figtree.license.txt`. Variable font support on RN 0.88 / New
  Architecture. Web fallback stack:
  `Figtree, -apple-system, "SF Pro Text", Roboto, sans-serif`.
- **Settings off-switch:** "Use Application Font" off = platform system font
  with the **same sizes and line heights**. The scale never changes, only the
  family.
- **Settings "Use Bold Font":** adds `+120` to the `wght` axis (clamped 900)
  for every style, plus the platform bold adjustment when using the system
  font. In RN: use the variable font's weight range; on iOS without variable
  font support, pick the nearest static weight (600/700/800) or use
  `fontWeight: '600'` etc. Do not use `fontWeight` + explicit wght on the
  same text in a way that double-bolds.

### 2.2 App type scale (Figtree)

From `Type.kt`. Sizes in sp/dp, line height in sp, tracking in sp.

| Role | Size / Line | Weight | Tracking | Typical use |
|------|-------------|--------|----------|-------------|
| displayLarge | 44 / 56 | 760→Bold | −1.0 | Wrapped hero numbers |
| displayMedium | 36 / 46 | 740→Bold | −0.75 | Wrapped, big stats |
| displaySmall | 30 / 39 | 720→Bold | −0.5 | Hero headings |
| headlineLarge | 26 / 33 | 720→Bold | −0.4 | Screen hero titles |
| headlineMedium | 22 / 28 | 700→Bold | −0.3 | **Screen headers** (ExpressiveHeader) |
| headlineSmall | 20 / 26 | 660→SemiBold | −0.25 | **Full player title** (20 bold) |
| titleLarge | 19 / 24 | 650→SemiBold | −0.2 | Section titles |
| titleMedium | 15 / 20 | 600→SemiBold | −0.1 | Card titles, row titles |
| titleSmall | 13 / 18 | 600→SemiBold | 0 | Small headings |
| bodyLarge | 15 / 21 | 400→Normal | 0 | **Mini player title** (15 medium/semibold), body |
| bodyMedium | 14 / 20 | 400→Normal | 0 | Card info, descriptions |
| bodySmall | 12 / 17 | 400→Normal | 0 | **Subtitles, metadata** (12) |
| labelLarge | 13 / 18 | 600→SemiBold | 0 | Buttons, chips, tabs |
| labelMedium | 12 / 16 | 560→Medium | 0 | Small labels |
| labelSmall | 11 / 14 | 500→Medium | 0 | Captions, minimum size |

Rules:

- **Minimum text 11 sp.** Never go below.
- Line height must clear the 1.25× math rule (enforced by
  `UiVerificationTest`). Small text 1.3–1.45×.
- **Tabular numbers** (`fontFeatureSettings: "tnum"`, Android
  `TabularNumbers`): all times, counters, stats, charts, badges.
- Numbers use Figtree with `tnum`; do not use a separate mono font for UI
  numbers (Android bundles Space Mono / Spline Mono only for some Wrapped /
  theme looks — see §2.4).
- **Bold font boost**: `BOLD_FONT_BOOST = 120`.

### 2.3 Lyrics typography

From `Type.kt`:

- Lyrics use real variable-font instances, not fake bold.
- Lead lines: wght 760/860 (SemiBold/Bold/ExtraBold slots mapped).
- Backing lines: one step lighter (700/780).
- Sub-line (translation/romanization): 560.
- Bold font setting adds `+120` to each (clamped 900).
- Active line weight/scale is theme-driven (`LyricsTheme.kt`).
- RN: use one variable font and animated `fontVariationSettings`/weight
  transitions only on non-animated frames; for karaoke, draw text with Skia
  Paragraph + variable font axis.

### 2.4 Decorative fonts (secondary, optional)

Android still bundles theme fonts used by Wrapped / special themes (verify
usage before keeping them):

- Playfair Display (400/600/700 + italics) — serif editorial
- Raleway (400–700) — light geometric
- Fraunces Soft (400 italic, 700/800) — soft serif
- Bricolage Grotesque — display grotesk
- Space Mono (400/700) — mono accent
- Spline Sans Mono (400–700) — mono accent

Rules for RN: ship only what is actually used. Prefer loading these lazily
(`expo-font` on demand) instead of bundling 2.5 MB at startup. If a Wrapped
slide or theme uses a decorative font, load it in that route's chunk. The
main UI uses Figtree only.

### 2.5 Font metrics fitting

- Cap system font scale at **1.3×** (`MAX_FONT_SCALE = 1.3`).
- On viewports narrower than **360 dp**, scale density so layout behaves as
  360 dp wide (`MIN_LAYOUT_WIDTH_DP = 360`).
- RN: implement a `useFittedScale()` hook that clamps
  `PixelRatio.getFontScale()` at render time and use `maxFontSizeMultiplier={1.3}`
  on Text; test with large accessibility fonts. Long labels must use
  `numberOfLines` + `ellipsizeMode="tail"`.

---

## 3. Spacing, layout and grid

Android uses dp values directly. Standardize these tokens:

| Token | Value | Use |
|-------|-------|-----|
| `space.0` | 0 | — |
| `space.1` | 2 dp | Hairline gap in grouped rows (`ExpressiveGroup` gap 2 dp) |
| `space.2` | 4 dp | Icon-to-text tight, chip inner |
| `space.3` | 8 dp | Tight stacks |
| `space.4` | 12 dp | Card gaps in rows, compact gaps |
| `space.5` | 16 dp | **Screen side padding**, header padding, group padding |
| `space.6` | 20 dp | Section gaps, lyric line gap |
| `space.7` | 24 dp | Cards inner, large gaps |
| `space.8` | 32 dp | Hero gaps |
| `space.9` | 40 dp | Stanza gap in lyrics |

Layout rules:

- **Screen side padding: 16 dp.** Headers: 16 dp horizontal.
- **Content bottom padding** must clear the mini player (≈ 98 dp clearance)
  and the bottom nav (≈ 84 dp / 94 dp / 80 dp depending on bar style). Use
  `contentBottomPadding()` from `MainShellNavBar.kt` as the reference.
- **44–48 dp** minimum touch target (44 dp chips/rows, 48 dp icon buttons,
  52 dp transport controls).
- **List container radius: 28 dp**; grouped rows use radii 18 dp outer /
  4 dp inner with a 2 dp gap (iOS inset-grouped look).
- **Max content width on tablets / wide screens: 680 dp** for mini player and
  centered content (`isTabletOrWideScreen()`, `isExpandedScreen()` helpers in
  `ui/common/AdaptiveLayout.kt`).
- **Safe areas:** edge-to-edge everywhere. Status/nav bars transparent with
  icon appearance driven by theme; player can override icon appearance.
- Landscape: a dedicated `FullPlayerLandscape` layout (artwork pane + lyrics /
  controls pane); phones support landscape, tablets use a wider layout.

### 3.1 Feed card sizing (`CardTokens.kt`)

- Cover height = **42% of screen width**, clamped **132–200 dp**.
- Square card width = cover height; wide card width = `coverHeight × 16/9`.
- Cover corner radius: **4 dp** (YouTube Music style); `CardTextArea` fixed
  **42 dp** tall for exactly two lines.
- Text: title 14/20 medium (1 line), info 12/16 muted (1 line).
- Gaps: card gap **12 dp**, cover→text **8 dp**, title→info **2 dp**, section
  gap **16 dp**.

---

## 4. Shapes

### 4.1 Material shapes scale (`Shape.kt`)

| Token | Radius |
|-------|--------|
| extraSmall | 8 dp |
| small | 12 dp |
| medium | 18 dp |
| large | 24 dp |
| extraLarge | 30 dp |

Named shapes:

- `ExpressiveHeroShape` 32 dp (Home stats hero card)
- `ExpressivePillShape` 50% (chips, pills)
- `HeroInnerShape` 24 dp
- `StatPillShape` 16 dp
- `ListContainerShape` 28 dp
- `BadgePillShape` 50%
- `NowPlayingCardShape` 18 dp
- `TrackRowShape` 16 dp
- `ArtworkShape` 12 dp
- Mini player card: **24 dp** (top-only when edge-to-edge & not glass:
  24 top / 0 bottom)
- Full player sheet top radius: **28 dp** during morph (`PLAYER_SHEET_CORNER_RADIUS`),
  then 0 at full screen
- Segmented controls: track 14 dp, selected pill 12 dp inner / 10 dp label pill
- Icons badges: circle

### 4.2 M3 Expressive 10-step scale

0, 4, 8, 12, 16, 20, 28, 32, 48, full. Connected button groups:
GroupLeft (20 start, 4 end), GroupMiddle (4), GroupRight (4 start, 20 end),
GroupSingle (20).

### 4.3 Squircle (continuous curvature)

Android implements a G2 superellipse (`SquircleShape`, k = `1.528665`,
cubic bezier control constants 0.712053, 0.566789, 0.030183, 0.455953,
0.087377, 0.345118, 0.242846, 0.144571). Use it for dock/nav pills and large
hero surfaces where iOS-like continuous corners matter. RN options: Skia
rounded rect path (`SkRoundedRect` with smooth corners) or an SVG path
generator. Keep the same constant k.

### 4.4 Group rows (iOS inset grouped)

`ExpressiveGroup.kt`: list container 28 dp; rows top/bottom radius 18 dp,
middle 4 dp; inner hairline dividers; 2 dp gap between rows; press scale
spring; each row min 56 dp, icon badge 36 dp, 16 dp horizontal padding.

---

## 5. Iconography

### 5.1 Android inventory

- 264 distinct Material Rounded icon imports in `ui/`, including
  `automirrored.rounded.*` for RTL (ArrowBack, ArrowForward, OpenInNew,
  QueueMusic, …). `material-icons-extended` adds ~11,400 classes in debug
  (removed by R8 in the shrunk build).
- Common icon glyphs: PlayArrow, Pause, SkipNext, SkipPrevious, Shuffle,
  Repeat/RepeatOne, Favorite/FavoriteBorder, QueueMusic, Lyrics, MoreVert,
  ExpandMore, ArrowBack, Search, Settings, Cast, Download, Share, Delete,
  Add, Check, Close, Edit, Sort, Tune, Timer, VolumeUp, GraphicEq, Headphones,
  Mic, Leaderboard, BarChart, Leaderboard, FilterList, DragHandle, etc.
- Custom glyphs: `QualityGlyphs.kt` (quality badges, haptics, USB/DAC),
  `NavigationGlyphs.kt` (tab glyphs for the liquid rail), `Wrapped` shapes,
  `ic_rheoson_logo_mono`, app icon variants.
- Quality badge (`PlayerQualityBadge.kt`): Apple Music–style quality label
  (Lossless / Hi-Res / AAC / Opus) with glass container.

### 5.2 Icon rules

- Style: **rounded**, filled when active/selected, outlined when idle.
- Sizes: 16 (inline small), 20 (compact rows, search), 22 (menu/row trailing),
  23 (nav items), 24 (default, buttons), 26–28 (transport), 44 (empty-state
  hero icon).
- Tint: `onSurfaceVariant` idle, `onSurface` / accent when selected.
- Material touch target wrappers: 44 dp for 24 dp icons; 48 dp for nav
  buttons.
- **iOS:** use SF Symbols (`expo-symbols`) for system affordances (chevrons,
  share, ellipsis, plus, search, play/pause can stay custom where branding
  matters). Map each icon name to an SF Symbol; provide Android vector
  fallback. Define one `Icon` component that takes `name`, `size`, `color`,
  `weight` and resolves platform glyphs.
- **Android:** use rounded Material-style vectors; avoid mixing icon packs.
- **Icon animations** (see `motion.transitions.md`):
  - Play/pause: crossfade + scale + slight rotation (mini player), pulse on
    press (transport), animated content swap.
  - Like heart: fill + spring pop + burst particles; double-tap on artwork
    triggers full like animation.
  - Download: circular progress ring; check mark on completion.
  - Nav tab icon: labeled pill expands, liquid lens highlight follows
    hover/press.
  - Shuffle/repeat: state color/indicator dot; no continuous animation.
  - Playing indicator: 3 small wave bars animate only while playing and
    visible.

---

## 6. Liquid glass

Android's glass is an opt-in experimental setting (`LocalLiquidGlass`) with a
hardware/OS gate: API 31+, hardware accelerated, not a low-RAM device. When
off or unsupported, surfaces fall back to
`surfaceContainerHighest.copy(alpha = 0.8f)` with the same shape.

### 6.1 Interactive glass recipe (`GlassRecipe`)

| Property | Value |
|----------|-------|
| Blur base | 8 dp |
| Blur bright | 12 dp |
| Blur dark | 4 dp |
| Brightness | 0.05 |
| Contrast | 1.0 |
| Saturation | 1.1 |
| Lens | radius = minDimension / 7 |
| Scrim range | 0.18 → 0.56 (depends on luminance; lighter content → more scrim) |
| Press blur | +1 dp |
| Press highlight | radial white 0.18 alpha × press progress |
| Press scale | 1.12 (1.04 for luminance surfaces like mini player/nav) |

Interaction: press progress spring (`dampingRatio 0.5, stiffness 300`),
touch position tracks the glow. Static surfaces use mid luminance `0.5`.

### 6.2 Header glass recipe

| Property | Value |
|----------|-------|
| Blur | 14 dp |
| Saturation | 1.35 |
| Brightness dark/light | 0 / 0.04 |
| Tint dark/light | black 0.34 / white 0.50 |
| Lens height / amount | 8 dp / 12 dp |
| Rim highlight | 1 dp |
| Sheen | vertical white gradient 0.07 dark / 0.16 light → transparent at 55% |

### 6.3 Liquid glass tint / fallbacks

- Nav rail tint: dark `#111319` at 0.32 alpha; light white at 0.30.
- `fletchmckee.liquid` recipe for floating nav / glass archive: frost 8 dp,
  refraction 0.05, curve 0.08, edge 0.012, saturation 1.1, dispersion 0,
  contrast 1.
- **RN plan:** iOS 26+ uses `expo-glass-effect` `GlassView` with tint and
  interactive press state. Android and older iOS use `expo-blur` with
  `intensity` matched to the dp values above, or a translucent solid
  `surfaceContainerHighest` at 0.8 if blur perf is poor. Gate glass on
  `Platform.OS === 'ios'` OS version or a device capability check; always
  keep the solid fallback visually complete. Never put a blurred/glass view
  inside its own source content — it is always a sibling overlay.
- Glass is used on: floating nav, mini player, player controls, header bars,
  pills, icon buttons, bottom nav, Wrapped archive, support card, lyric
  buttons.

---

## 7. Elevation and surfaces

- Dark theme depth comes from surface container steps, not drop shadows.
- Use shadows sparingly: bottom sheets, floating nav dock, mini player (glass
  shadow is part of the effect), context menus.
- Card hierarchy: `surfaceContainer` (default list) < `surfaceContainerHigh`
  (mini player, elevated card) < `surfaceContainerHighest` (menu rows).
- Pressed state: scale 0.96–0.98 spring + ripple (Android) / opacity 0.85
  (iOS); never change layout on press.
- Selected state: raised segmented pill (surfaceBright in dark, surface in
  light) or soft accent tint (`primary` at 0.16 alpha) for iOS-style tab
  chips.

---

## 8. Haptics

From `Theme.kt`: one app-wide `LocalHapticFeedback` gate; Settings > Haptic
Feedback off = silent. System touch feedback still applies.

Android types used (counts from `ui/`):

| Type | Count | Where / RN mapping (`expo-haptics`) |
|------|-------|-------------------------------------|
| `ContextClick` | 85 | Every button/row/chip tap → `impactAsync(Light)` (Android) / `selectionAsync` (iOS, for pickers) |
| `TextHandleMove` | 25 | Slider drag ticks (volume, seek, speed) → `selectionAsync` throttled |
| `LongPress` | 24 | Menu open, drag start, hold → `impactAsync(Medium)` |
| `ToggleOff` / `ToggleOn` | 13 / 10 | Switch change → `impactAsync(Light)`; iOS use `selectionAsync` |
| `Confirm` | 7 | Like, add, download complete → `notificationAsync(Success)` |
| `SegmentTick` / `SegmentFrequentTick` | 5 / 4 | Segmented control / scrub tick → `selectionAsync` |
| `GestureEnd` | 5 | Swipe dismiss threshold crossed / gesture end → `impactAsync(Medium)` |
| `GestureThresholdActivate` | 1 | Drag threshold reached → `impactAsync(Medium)` |
| `Reject` | 1 | Invalid action → `notificationAsync(Error)` |

Rules:

- Haptics only on physical state change (toggle, threshold, confirm), never
  on every animation frame.
- Scrub haptics are throttled (`rememberScrubHaptics` in `PlayerSeekBar.kt`).
- Silent when Settings > Haptic Feedback is off; respect iOS
  `UISelectionFeedbackGenerator` limits and Android system settings.
- No custom vibration patterns longer than ~20 ms.

---

## 9. Motion tokens

Full behavior list in `motion.transitions.md`. Tokens:

### 9.1 Durations (ExpressiveMotion)

| Token | Value |
|-------|-------|
| Quick | 160 ms |
| Standard | 300 ms |
| Emphasized | 440 ms |

### 9.2 Springs

| Name | Damping | Stiffness | Settle |
|------|---------|-----------|--------|
| `spatialFast` | 0.90 | 1400 | < 150 ms |
| `spatialDefault` | 0.88 | 650 | ~150 ms to 2%, ~270 ms to 0.1% |
| `spatialSlow` | 0.90 | 400 | ≤ 250 ms |
| `spatialSpring` (legacy alias) | = spatialDefault | | |
| `effectsFast` | 1.0 (no bounce) | 1500 | fast fade |
| `effectsDefault` | 1.0 | 700 | ~250 ms |
| `effectsSlow` | 1.0 | 400 | — |
| Player sheet open | 0.90 | 420 | ~210 ms to 98% |
| Player sheet close | 0.92 | 480 | faster |
| Glass press | 0.5 | 300 | bouncy glow |
| Play/pause icon scale | 0.55 | 420 | pop |
| Play/pause icon spin | 0.62 | 460 | rotate to 0 |
| Press scale feedback | `spatialFast` | target 0.96 | |

No overshoot above 1% (`MotionVerificationTest`: overshoot < 0.01, damping ≥ 1
for effects). In Reanimated: use `withSpring(config)` with
`dampingRatio` / `stiffness` (Reanimated 4 supports these names; verify in
SDK 58 docs). For opacity/color use `withTiming` + bezier or
`withSpring` with dampingRatio 1.

### 9.3 Easing (legacy/Wrapped)

| Name | Curve |
|------|-------|
| Editorial ease-out | cubic-bezier(0.16, 1, 0.3, 1) |
| Editorial settle | cubic-bezier(0.22, 1, 0.36, 1) |
| Slide nav | cubic-bezier(0.2, 0, 0, 1) |
| Lyric glide | cubic-bezier(0.41, 0, 0.12, 0.99) |
| Standard Android | `tween` defaults / FastOutSlowIn for simple cases |

### 9.4 Navigation transitions

- Forward push: slide in from right; outgoing page slides left by 25%.
- Back: reverse (incoming from left 25%).
- "Restored motion" routes (Settings, Search, Stats, Storage, Downloads,
  Modules, Home sections, Excluded songs, imports/logins): fade + scale
  0.92 + slide 1/24 — keep for familiarity.
- Predictive back (Android) / edge-swipe back (iOS): interactive
  scale/round/dim of the outgoing screen; full spec in `02`.

---

## 10. State patterns

Every data surface defines:

1. **Loading** — skeleton matching final layout (shimmer sweep), never a
   centered spinner for primary content.
2. **Empty** — icon + title + one-line reason + primary action.
3. **Error** — inline retry row/toast; full-screen error only for routes.
4. **Offline** — cached content stays visible with an offline banner; queued
   mutations retry on reconnect.
5. **Refreshing** — pull-to-refresh indicator (M3 style) without clearing
   current content.
6. **Partial** — pagination footer spinner; disabled controls while loading.

Buttons: enabled, pressed, focused, disabled (38% content alpha), loading
(keep width, replace icon with small spinner).

---

## 11. Accessibility

- Targets ≥ 44 dp; content descriptions on every icon-only control.
- Selected state exposed (`accessibilityState={{ selected }}`), roles
  (tab, button, header, switch, adjustable).
- Do not encode meaning in color alone (like = filled icon + state; download
  = check/ring + text).
- Contrast ≥ 4.5:1 body, ≥ 3:1 large text and controls.
- Reduced motion: disable entrances/ambient loops; keep instant state changes
  and opacity fades ≤ 100 ms.
- Dynamic type capped at 1.3×, layout designed for 320 dp width minimum,
  test 360 dp.
- RTL: use `start`/`end` everywhere; auto-mirror icons (Android
  `automirrored`); lyrics duet sides swap.
- Screen reader labels: time labels announce "Elapsed time / Remaining time"
  (`player_time_elapsed` / `player_time_remaining` strings), toggle hints,
  queue reorder actions.
- Focus order follows visual order; dialogs trap focus.

---

## 12. RN theme implementation sketch

```
src/theme/tokens/
  color.util.ts        // hex mixing, alpha, contrast, luminous helper
  colors.tokens.ts     // four themes, AMOLED blend, OS scheme resolution
  typography.tokens.ts // Figtree type scale, weights, bold boost
  spacing.tokens.ts    // space.0–space.9
  radius.tokens.ts     // shape scale, named shapes, segments
  motion.tokens.ts     // durations, springs, press scale, easings
  glass.tokens.ts      // liquid glass recipe and fallback values
  layout.tokens.ts     // touch targets, content width, sheet geometry
src/theme/provider/
  theme.context.ts     // theme value and context types
  ThemeProvider.tsx    // context provider
  useTheme.ts          // theme hook
```

Hooks live in `src/hooks/ui/` (`useAppReducedMotion.ts`, `useFittedScale.ts`).

`useTheme()` returns:

```ts
type Theme = {
  name: 'light' | 'dark' | 'blueCity' | 'darkAmber';
  isDark: boolean;
  isAmoled: boolean;
  colors: ThemeColors;
  typography: typeof typography;
  space: typeof spacing;
  radii: typeof radii;
  motion: typeof motion;
  glass: typeof glass;
  fontsReady: boolean;
  hapticsEnabled: boolean;
  reduceMotion: boolean;
  glassCapable: boolean;
  themeNames: readonly ThemeName[];
  setTheme: (name: ThemeName) => void;
};
```

Do not render raw hex values in components. Lint rule / review check: any
`#` or `rgb(` outside `src/theme` and asset code is a defect. Animated colors
use Reanimated shared values + `interpolateColor` where possible, not React
state.
