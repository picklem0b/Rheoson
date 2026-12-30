# 10 — Gap Review (Android 3.5.0 / code 24)

This review checks docs `01`–`08` against the native Android tree at
`apps/android/` (version 3.5.0, code 24). It lists what the earlier docs
missed. When a doc and the app disagree, the app is the source of truth for
behavior; the docs remain the design bar for the React Native port.

## 1. Lyric sharing (undocumented flow)

Source: `ui/player/lyricsshare/` (~2,165 lines, 8 files).

| File | Role |
|------|------|
| `SelectLyricsScreen.kt` | Pick one lyric line (or the whole song) from a list |
| `SharePreviewScreen.kt` | Live card preview, theme/aspect selector, save + share actions |
| `ShareLyricsDialog.kt` | Host dialog that owns the flow from `ModernLyricsView` |
| `ShareCardRenderer.kt` | Draws the card bitmap off the UI thread |
| `ShareCardSpec.kt` | Card data: track, artist, artwork, lyric line, theme, aspect, watermark |
| `ArtworkResolver.kt` | Resolves high-res cover art for the card |
| `ColorSnap.kt` | Snaps sampled colors to readable theme pairs |
| `ColorContrastHelper.kt` | WCAG contrast checks/fixes for card text |

Flow: long-press a synced lyric line in `ModernLyricsView` → share selection
(active line preselected; whole-song mode from the options menu) →
`ShareLyricsDialog` opens a snapshot (the session keeps the song and lyrics
it opened with even if playback advances) → `SharePreviewScreen` → render to
bitmap → Android share sheet or save to MediaStore.

Notes for RN:
- Use `react-native-view-shot` or Skia to render a fixed-size card;
  do not screenshot the live player UI.
- Keep the snapshot semantics: capture track + lyrics + line index once on open.
- Share cards include the app name/credit; keep the creator credit intact.
- Card rendering must run off the JS thread where possible; large cards can
  take 100–300 ms.

Routes/params to add to `04`: share screens are dialog-hosted, not NavHost
destinations. `AccentSettingsPage` (Settings → Accent color) is also missing
from the `04` route table.

## 2. Additional data sources and features

These packages exist in `data/` but are absent or under-described in `05`:

- `data/jiosaavn/JioSaavnService.kt` — JioSaavn catalogue and direct CDN
  stream resolver (`Accept-Language: en-IN`). Optional lossless source for
  matching tracks. **Now off by default (opt-in)** in 3.5.0 because it is an
  India-only catalogue. RN: skip unless product asks for it, and keep it
  opt-in if added.
- `data/lossless/LosslessMusicApi.kt` — quality/probe layer above streaming
  providers, with cooldowns.
- `data/generate/` — `GenerateRepository`, `TasteProfile`, generated mixes
  (prompt/taste-driven playlists shown in Feed/Home). Include in P2.
- `PlaylistNamer` — local playlist auto-naming helper.
- `data/video/` — synced video lookup/state; `data/canvas/` — album canvas
  motion artwork (P3 for RN, matching existing "Canvas" exclusion).
- `data/plugin/` — plugin surface for optional add-ons/providers (P3).

## 3. UI files missing from `03` / `04`

Add or fold into the closest component doc:

- Local library: `LocalSongsPanel`, `LocalMusicHubComponents`
  (local browsing, folders, duplicates, tag editing entry points).
- Podcasts: `PodcastComponents` (show/episode rows, playback speed,
  download state).
- Settings sections: `SettingsScrobblersSection`,
  `SettingsTransferSection`, `SettingsConnectorsSection`,
  `SettingsServiceGlyphs`.
- Feed: `FeedShelves`, `FeedTiles`, `CardPrimitives`, `ShelfHeaderV2`,
  `FeedRecommendationExclusions`, `ShelfCardSkeletons`,
  `ShelfCommunityPlaylistCard`, `ShelfFeaturedCard`.
- Moods: `MoodsScreens`, `MoodMosaicPattern`, `MoodTileColors`,
  `MoodTileSizing`.
- Stats: `ListeningStatsCharts` (hour/day/artist charts), `ListeningStats`
  ranges and empty states.
- Player: `LiquidBubbleHighlight`, `SystemBarIconAppearance`,
  `OldLyrics*` (legacy lyrics style), automix visuals (`AutoMixPopupState`,
  waveform/pill states) and the lyric share flow above.
- Lyrics intro/signature: `LyricsSignature.kt` / `OldLyricsSignature.kt`
  show a short styled intro card while lyrics load.

## 4. Expo / React Native platform gaps (`06`, `07`)

The first docs cover code structure and RN perf rules but miss Expo runtime
and store constraints:

- **Expo Go limits:** background audio, foreground service, notifications,
  local native modules, widgets, equalizer and liquid glass cannot be tested
  in Expo Go. A custom dev build (or EAS Build) is required from day one.
- **EAS:** plan `eas.json` profiles (development sim/device, preview APK,
  production AAB/IPA); use EAS Update for JS-only fixes with channels and
  runtimeVersion; build numbers/versionCodes are managed by EAS.
- **New Architecture:** Expo SDK 58 defaults to Fabric/New Architecture;
  audit libraries for legacy-arch-only issues (`react-native-track-player`,
  `expo-audio` background modes, Skia, gesture handler).
- **Android 15 edge-to-edge:** target SDK 35 enforces edge-to-edge. Use
  `react-native-edge-to-edge`/`expo-system-ui` and safe-area insets
  everywhere; verify navigation bar contrast.
- **Android 16 / 16 KB page size:** requires NDK/runtime 16 KB alignment;
  use current Expo/RN prebuilds and check native libraries in release builds.
- **Foreground service & notifications:** background playback needs a media
  foreground service (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`,
  `POST_NOTIFICATIONS` runtime permission on Android 13+). iOS needs
  `UIBackgroundModes: audio` and an audio session category; the lock-screen
  controls come from the audio module, not a JS UI.
- **Secure storage:** store Last.fm/YouTube/Spotify session cookies/tokens in
  `expo-secure-store` (Keychain/Keystore), never AsyncStorage.
- **Code quality tooling:** add ESLint (expo config), Prettier, `tsc
  --noEmit`, and a CI workflow. Add unit tests (Jest + React Native Testing
  Library) for logic and Maestro/Detox smoke flows for player, library,
  lyrics and settings on real builds. Establish a perf trace workflow
  (React DevTools Profiler + Android Studio profiler) before optimising.
- **Fonts/assets:** bundle Figtree (SIL OFL) via `expo-font`; keep OFL text
  with the font. Do not load fonts from the network at startup.

## 5. Licensing and credits

- The repository root is Apache-2.0, but the Android app is a GPL-3.0
  derivative of LastWave-Native. Keep GPL-3.0 notices/source for the Android
  app; add `NOTICE` and root license references to any distribution.
- Figtree is SIL OFL 1.1; include the license and reserved font name rules.
- `LyricsSignature.kt` and `oldlyrics/OldLyricsSignature.kt` carry a
  third-party lyrics-design credit (`© @pyrexus`). Keep the credit/notice in
  the port; do not copy the design without attribution.
- JioSaavn and YouTube Music are unofficial providers; the app grants no
  rights to their content. Keep the NOTICE disclaimer.

## 6. Current performance lessons added in 3.5.0

Home/Stats lag root causes found in the Android code and applied there:

- Static top-level state collection recomposed the whole screen on every
  refresh; Home/Stats now keeps refresh work scoped to the visible tab and
  pauses/coalesces it while the list scrolls.
- Local mode no longer runs a redundant 30 s Room reload; Room change events
  already drive updates.
- Rows recompute off the main thread and keep stable content keys; artist
  parsing is cached per row.
- For RN: follow the same rules — no background refetch storms, pause/queue
  refresh during scroll, memo row components (`React.memo`) with stable keys
  and callbacks (`useCallback`), and cancel in-flight work on blur.
- Keep the debug APK small by excluding IDE tooling jars from shrunk builds;
  release shrinking still keeps `-dontobfuscate`/`-dontoptimize` until R8
  behavior is verified on a device.

## 7. Design system alignment backlog (deferred)

The current RN look is accepted for now. These items are saved for later before
screen-by-screen visual matching or if the design drifts.

- **Theme model:** Android uses `ThemeMode` (SYSTEM/LIGHT/DARK), `AccentMode`
  (DYNAMIC wallpaper / MANUAL / MONOCHROME), artwork accent while playing,
  AMOLED, liquid glass, MD3 nav bar, hide tabs, bold/custom font, and app icon.
  RN currently has four fixed theme chips, AMOLED, and haptics only.
- **Extra palettes:** Blue City and Dark Amber do not exist in Android theme
  code. Decide later whether to keep them as RN extras or remove them for an
  exact copy.
- **Exact token values:** Android Signature Dark uses background `#09070C`,
  surface `#0D0A10`, and containers `#120C16` / `#1B131F` / `#231A28`; RN dark
  uses `#0C0C0E`, `#161619`, `#1C1C20`, `#232328`. Android light secondary/
  tertiary are `#A23F63` / `#7D5260`; RN uses `#8F4A64` / `#7A5068`.
- **Android accent presets to port later:** Crimson `#E03030`, Violet
  `#7C4DFF`, Ocean `#2196C6`, Sage `#6B9E6B`, Amber `#E0A030`, Rose
  `#E0507A`, Vanilla Gold `#D9BD82`, plus custom accent and monochrome.
- **Font weights:** Android uses Figtree variable `wght` values (760, 740,
  720, 650, ...). RN currently maps them to the nearest standard weight.
  Recheck when adding exact variable weight support.
- **Components:** primitives approximate Android Material 3 Expressive
  components. Compare each component against its Android source while porting
  screens.
- **Defaults to verify:** Android defaults are dynamic color and custom font
  on; confirm which defaults RN should inherit when the theme model is ported.
