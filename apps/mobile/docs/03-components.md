# 03 — Component Catalog

Every component in the Android UI, with anatomy, sizes, states, animation and
the React Native plan. Android paths are relative to
`apps/android/app/src/main/java/com/rheoson/app/ui/`.

Markers: **P0/P1/P2/P3** priority; **Direct / Adapted / Redesign / Defer** RN
mapping.

---

## 1. Foundation components

### ThemeProvider (`theme/Theme.kt`) — P0, Direct
- Resolves theme mode (system/light/dark), AMOLED, accent mode, signature
  theme, artwork color, dynamic color.
- Applies transparent system bars with light/dark icon appearance; the full
  player can override icon appearance.
- Provides density fitting (max font scale 1.3, min width 360 dp), haptic
  gate, glass flag, bold font flag, nav-bar style flag, hide-tabs flag.
- RN: `ThemeProvider` context + `useTheme()`. Use `expo-status-bar` /
  `expo-system-ui` for bar styles; `react-native-edge-to-edge` or
  `SystemBars` for Android edge-to-edge (verify SDK 58). Root `SafeAreaProvider`.

### Liquid glass (`theme/LiquidGlass.kt`) — P1, Adapted
- `isDeviceGlassCapable()`: API 31+, hardware accelerated, not low-RAM.
- `Modifier.liquidGlass(...)` with the recipes in `01-design-system.md`.
- `LiquidGlassContainer`, `LiquidGlassActionPill`, `LiquidGlassIconButton`,
  `LiquidGlassSurface`, `LiquidGlassCard`, `headerLiquidGlass`.
- `SquircleShape` continuous corner path.
- Backdrop source/sibling pattern: a `LayerBackdrop` captures the content;
  glass surfaces are siblings and draw blurred/refracted backdrop + scrim +
  highlight + shadow.
- RN: `GlassSurface` component. iOS 26+ uses `expo-glass-effect` `GlassView`
  (interactive where needed); elsewhere `expo-blur` `BlurView` with
  `intensity` from blur dp + tinted overlay + 1 dp rim highlight, or solid
  fallback. Must support `disabled` (accessibility reduce transparency) and
  low-end fallback.

### Typography (`theme/Type.kt`) — P0, Direct
- `Text` wrapper with presets (`displayLarge`…`labelSmall`), optional
  `tabular` (tnum), `bold` boost, default truncation props.
- RN: `AppText` component with `variant`, `color` (semantic), `tabular`,
  `align`, `numberOfLines`. Never pass raw fontSize in feature code.

### Motion (`common/ExpressiveMotion.kt`) — P0, Direct
- Spring presets, `expressivePressScale` (press → scale 0.96 with
  spatialFast), `expressiveBounceClickable`.
- RN: `PressableScale` component using Gesture Handler `Gesture.Tap` or
  `Pressable` + Reanimated; `usePressScale()`.

### Ambient gate (`common/AmbientAnimations.kt`) — P0, Direct
- `AmbientAnimationsGate(visible)`, `rememberAmbientFloat`,
  `playingMarquee` (one pass).
- RN: `AmbientGate` context; `useAmbientActive()`; `useMarqueeOnce(isActive)`.

### Adaptive layout (`common/AdaptiveLayout.kt`) — P1, Direct
- `rememberWindowSizeClass`, `isTabletOrWideScreen` (≥ 600 dp),
  `isExpandedScreen` (≥ 840 dp).
- RN: `useWindowDimensions()` helpers + breakpoints. Tablets: wider grids,
  two-pane player, max content width 680 dp.

### Edge-to-edge helpers (`common/EdgeToEdge.kt`) — P0, Adapted
- Safe drawing padding helpers, dialog window edge-to-edge.
- RN: `useSafeAreaInsets()` + `SafeAreaView` edges; modal sheets handle
  bottom inset.

### Predictive back wrapper (`common/PredictiveBackScreen.kt`) — P1, Adapted
- See `02-motion-and-transitions.md` §2.4.
- RN: native stack handles Android predictive back (enable in `app.json`);
  iOS swipe-back built in. Custom overlay screens implement the transform
  manually.

### Launch brand (`common/LaunchBrand.kt`) — P2, Redesign
- Logo/brand intro shown from launch; `RheosonLogo`, `RheosonBrand`,
  `LaunchBrandHost`.
- RN: animated splash logo; hold native splash until auth/settings hydrate
  then fade; no flicker.

### Icons — P0, Redesign
- `RheosonIcon` wrapper mapping a semantic name to SF Symbol (iOS) or
  rounded vector (Android). Sizes 16/20/22/23/24/26/28. See
  `01-design-system.md` §5.

### Loading indicators (`common/ExpressiveLoadingIndicator.kt`) — P1, Direct
- Expressive loading indicator + inline small variant.
- RN: Reanimated/Skia morphing indicator or simple spinner; inline uses 16 dp.

### Artwork (`common/ArtworkImage.kt`, `ArtworkViewModel.kt`,
`PlaylistCover.kt`) — P0, Direct
- Artwork loaded with normalized URL/upscale YouTube art, placeholder
  gradient while loading, crossfade 350 ms, shape clipping.
- `ArtworkViewModel` resolves high-res artwork (Spotify/Apple/Tidal/Deezer)
  for a track; caches results.
- `PlaylistCover`: 2×2 collage for playlists, rounded; fallback gradient with
  music note.
- RN: `Artwork` component on `expo-image` (`contentFit`, `transition={350}`,
  `placeholder` blurhash, `recyclingKey`); collage `PlaylistCover`.

### Grouped list (`common/ExpressiveGroup.kt`) — P0, Direct
- `ExpressiveGroup` container (28 dp radius, 2 dp gap between rows),
  `ExpressiveGroupRow`, `ExpressiveGroupTrackRow`, `ExpressiveGroupToggleRow`,
  `GroupIconBadge` (36 dp), `groupShape(position)` (18 dp outer / 4 dp inner),
  group press scale.
- Row: min height 56 dp, icon badge 36 dp, title 15/20, subtitle 12/17,
  trailing chevron/switch/icon, 16 dp horizontal padding, press feedback.
- RN: `Group`, `GroupRow`, `GroupIconBadge`, `groupShape()`.

### Segmented controls (`common/IosSegmentedControl.kt`) — P0, Direct
- `IosSegmentedChipRow`: horizontally scrolling soft rounded track
  (`surfaceContainerHigh`, radius 14 dp, 2 dp padding, 16 dp side padding).
- `IosSegmentedChip`: 44 dp touch target, 36 dp pill, selected pill raised
  (`surfaceBright` dark / `surface` light), 12/10 dp radii, labelLarge,
  selected SemiBold, `Role.Tab`, no ripple, ellipsis.
- `IosTabChip`: 44 dp pill; selected = primary at 0.16 alpha fill + primary
  text; unselected = `surfaceContainerHigh` 0.65 alpha + onSurfaceVariant;
  optional count label; 14 dp horizontal padding.
- RN: `SegmentedTrack`, `SegmentChip`, `TabChip`. Animate selection pill with
  Reanimated layout (shared element) or `withTiming` background color.

### Connected button group (`common/ConnectedButtonGroup.kt`) — P1, Direct
- Asymmetric segmented group (20/4 dp corners), icon + label items, selected
  state. RN: `ConnectedButtonGroup` with animated selection.

### Buttons, pills and chips
- `ExpressiveShuffleButton` (48 dp, shuffle icon, active accent),
  `ExpressiveHeaderIconButton` (44 dp), `ExpressiveAddToQueueButton` (44 dp).
- `FloatingToolbar` — floating glass action bar for selection contexts.
- `OverflowMenuButton` — three-dot menu trigger (44 dp) opening dropdown.
- `ExpressiveLoadingIndicator`, `ExpressiveSelectionSheet` (see §4).
- RN: `IconButton` (44/48 dp, variants), `PillButton`, `Chip`,
  `IconButtonGlass`.

### Headers and surfaces
- `ExpressiveHeader` — tight screen header: 22 sp bold title, 12 sp
  one-line subtitle, 16 dp sides, optional back button + actions, optional
  glass wash (`headerGlassWash`), `AnimatedTopBarSurface`,
  `GlassHeaderLayout` (shared collapsing header scaffold).
- `ExpressiveHeaderIconButton`, `HeaderActionIcon`.
- RN: `ScreenHeader` with `large`/`inline` modes, Reanimated collapse for
  detail screens (see `CollapsingStatsHeader`).

### State components (`common/` + feature files)
- Empty state (`PlaylistComponents.EmptyState`, `LocalEmptyState`,
  `FeedEmptyState`, `WrappedEmptyScreen`): icon 44–56 dp, title, message,
  optional action.
- Loading (`LoadingState`, skeletons in feed cards, discover, etc.).
- Error rows with retry.
- RN: `EmptyState`, `ErrorState`, `Skeleton`, `SkeletonShimmer` primitives.

---

## 2. Player components

### PlayerHost (`player/PlayerHost.kt`) — P0, Adapted
- Owns playback state, player expansion progress, morph, mini/full
  mounting, overlays (sleep timer, now playing button, download overlay,
  support prompt, add-to-playlist), snackbar host, bottom nav slot,
  back handling, tab state, and composition locals (player, add-to-playlist,
  view model, clearance).
- RN: `PlayerLayer` mounted at root (above tabs, below modals). Holds the
  root `progress` shared value, full player mount state, overlay portals.
  See `02` §5.

### MiniPlayer (`player/MiniPlayer.kt`) — P0, Redesign (new iOS card)
- Card 24 dp radius / top-only corners when edge-to-edge (phone, not glass),
  14 dp side margin, max width 680 dp; glass or neutral card.
- Artwork 48 dp rounded square; title 15/20 (1 line), artist 12/17 (1 line);
  marquee once while playing; play/pause 44 dp + next 44 dp (optional
  previous on tablet/expanded?); 2 dp progress line (scaleX).
- Swipe: left/right track skip, down dismiss, up expand; drag alpha; haptics.
- Compact docking beside nav pill; animate play/pause icon (see `02` §4.2).
- Material 3 variant with tonal card and animated corner/artwork.
- RN: `MiniPlayer` with Gesture.Pan, Reanimated styles, `expo-image`.
- Sub-parts: `AnimatedPlayPauseIcon`, `MiniPlayerProgress`,
  `MiniPlayerTimeline` (thin seek line), `PlayingWaveBars` (3 bars loop).

### FullPlayer (`player/FullPlayer.kt`) — P0, Redesign
- Root of the full player; handles background style, ambient color,
  full-bleed hero, header, tabs, swipe/drag, like motion, sheets, lyrics.
- Layout per tab (Now Playing / Lyrics / Queue). Landscape variant
  (`FullPlayerLandscape.kt`).
- Sub-components:
  - `StaticArtworkHero` — full-bleed artwork with bottom fade, 350 ms
    crossfade.
  - `FluidArtworkBackground` / `BeatSyncFluidBackground` — fluid shader
    background, beat sync, pauses when closed/backgrounded; reduced/battery
    fallback to static blur.
  - `CanvasArtworkPlayer`, `CanvasVideoPlayer`, `CanvasMotionBackdrop`,
    `SyncedVideoPlayer`, `SyncedCoverVideoPlayer`, `FullscreenLandscapeVideoStage`
    — replace artwork when Canvas or synced video active (P2/P3 in RN).
  - `PlayerArtwork`, `PlayerQualityBadge` (`AppleMusicQualityBadge`).
  - `PlayerLikeButton` + `PlayerLikeAnimation` (see `02` §6.6).
  - `PlayerControls` (`MainControls`, `PlayerModeButton`, `PlayerUtilityControls`,
    `DeckWaveform`, `YouTubeLikeButton`), `ExpressiveTransportControls`,
    `PlayerSeekBar`.
  - `NowPlayingMiniLyrics` + `PlayerLyrics` (inline mini lyrics strip).
  - `QueuePanel`, `ModernLyricsPanel` (tab bodies).
  - `SignalPathDialog`, `AudioControlsSheet`, `VolumeSlider`,
    `SleepTimer`.

### Transport controls (`ExpressiveTransportControls.kt`,
`PlayerControls.kt`) — P0, Redesign
- 5 controls: shuffle, previous, play/pause, next, repeat (variant shapes).
- Sizes: skip 52 dp, play 64–72 dp (design-dependent), utility 44–48 dp.
- Press scales (0.88 skip, pulse play 1.07), nudges, icon crossfade,
  haptics.
- Repeat modes: off → all → one (icon + accent + tiny underline/dot);
  shuffle on/off (accent); tiny "queue" and "lyrics" utility row.
- `DeckWaveform` — mini waveform/seek for automix deck? (P3).
- `YouTubeLikeButton` — video like action (P2).

### Seek bar (`player/PlayerSeekBar.kt`) — P0, Redesign
- `PlayerProgressSlider` / `SeekBar`: default 5 dp capsule + round knob,
  wavy track, waveform style; 44–48 dp hit area; scrub state (knob scales,
  time follows finger), haptic ticks, commit on release.
- `SeekTimeRow`, `SeekTimePill`: elapsed left, total right; tap time toggles
  elapsed/total ↔ −remaining; 44 dp pill; tabular digits; slide/fade toggle
  animation; hours formatting; `--:--` unknown. Accessibility labels.
- `rememberThrottledProgress`, `rememberScrubHaptics`,
  `ensureLuminousForDarkBackground`.
- RN: `SeekBar` with Gesture.Pan, Reanimated knob; text is React state
  updated at most 1/s or >2% (or Reanimated text via Skia only for waveform).

### Queue (`player/QueuePanel.kt`) — P0, Redesign
- Header (Up next, clear queue, lock/shuffle state), current + upcoming rows
  with numbers, drag-to-reorder, swipe-to-remove (Undo notice), swipe other
  way to add to playlist, grouped row shapes, notices popup.
- RN: use a reorderable list or drag handle + Reanimated; Swipeable rows;
  notice toast with Undo.

### Lyrics components — P0/P1, Redesign
- `ModernLyricsPanel` (tab host): synced list, plain view, empty/not found,
  loading, source/style/size/offset/options dialogs, controls.
- `ModernSyncedLyricsList`, `LyricGroupRow`, `LyricInterludeRow`,
  `LyricIntroRow`, `LyricSubLine` — row staging: anchor 18%, gaps 20/40 dp,
  active scale/alpha, line focus transition, karaoke canvas, glow, subline
  reveal, duet staging, tap-to-seek, follow scroll with `LYRIC_EASE`.
- `ModernLyricsKaraokeCanvas`, `LyricsLetterWave`, `KaraokeLineSplitter` —
  letter/syllable wave fill, lift 2.5 dp, glow blur, non-Latin support.
- `ModernLyricsPlainViews`, `ModernEmptyLyricsView`.
- `LyricsAmbientBackdrop` — subtle animated art/glow behind lyrics.
- `LyricsSignature` (`LyricsSignatureStatus`, `SignatureCard`,
  `SignatureWordmark`, `SignatureEqualizer`, `SignatureLoadingLine`,
  `SignatureNotFound`) — brand/empty/loading states.
- `ModernLyricsControls` — seek bar with `SeekTimePill`, transport, options.
- `LyricsOptionsMenu`, `LyricsSourceDialog`, `LyricsStyleDialog`,
  `LyricsSizeDialog`, `LyricsOffsetDialog`, `LyricsTheme` (theme specs),
  `LyricsUiState`, `LyricsPlaybackClock`, `WaveLyricsTiming`,
  `LyricsAnimationTiming`.
- `NowPlayingMiniLyrics` — inline line with slide transitions.
- RN plan: build a Skia lyric renderer: one `Paragraph` / text runs per line,
  per-glyph time windows, shared playback clock in a worklet/shared value
  (no JS state per frame), blur glow only on active words via Skia mask or
  shadow fallback. Use FlashList for rows; active row anchored at 18% via
  animated scrollTo. Test on word-synced, line-synced, plain, duet, RTL, CJK.
  `LyricsStyle` themes via token config.

### Audio controls & EQ — P1/P2, Adapted
- `AudioControlsSheet`: app volume slider, speed (0.25×–? via slider), pitch
  slider, EQ/AutoEq entry, haptics controls (mode Whole song / Bass & beats /
  Vocals only, intensity), output/loudness sections.
- `SettingsEqualizerSheet`: 10-band EQ curve graph (Skia) + band sliders +
  presets; `AutoEqScreen`: target profiles, preamp, filter list (PEQ import),
  response chart.
- RN: volume/speed/pitch map to `expo-audio` capabilities (verify); haptics
  to expo-haptics; EQ/DSP is P3 (no native DSP) — show controls disabled or
  hide in first version; visual EQ preview can remain if backed by a JS
  biquad? Prefer P3/defer.

### Signal path — P2, Redesign
- `SignalPathDialog`: pipeline nodes from source → decoder → DSP → output,
  verdict pills, health rows, route labels. RN: read-only info dialog using
  player/audio route info.

### Like button (`PlayerLikeButton.kt`, `PlayerLikeAnimation.kt`) — P0/P1,
Redesign
- 44 dp heart button, press scale, fill animation, `PlayerLikeMotion` targets
  (artwork, button, pause/next for the animation), `PlayerLikeAnimation`
  burst (physics heart split + particles ≤1.65 s), reduce motion gate.
- RN: heart pop (Reanimated) + optional Skia particle burst.

### Overlays — P1, Redesign
- `DraggableNowPlayingButton` (alternative mini player, circular art +
  progress ring, drag, close target).
- `DraggableSleepTimerOverlay` (countdown pill with ring, tap cycles, drag
  to cancel).
- `DraggableDownloadOverlay` (download progress bubble, tap opens Downloads).
- `MiniPlayerAwareSnackbarHost` (snackbar above mini player).
- `BottomNavigationOverlay` (nav slot).
- `AddToPlaylistDialog` / `AddToOfflinePlaylistDialog` (search, checkmarks,
  create new, duplicate detection, quick create).
- `TrackContextMenuSheet`, `TrackDetailsSheet`, `TrackMiniTraySheet` — see §4.
- `PlayerCastMenuRow` (Cast row; P3), `PlayerQualityBadge`
  (`AppleMusicQualityBadge`).

### Video / Canvas / Automix (P2/P3, Defer or simplified)
- `CanvasArtworkPlayer`, `CanvasVideoPlayer`, `CanvasMotionBackdrop`,
  `CanvasContentMode` (canvas loops instead of static art).
- `SyncedVideoDialog`, `SyncedVideoPlayer`, `SyncedVideoViewModel`,
  `SyncedVideoControls`, `SyncedVideoSupport` (video candidate picker, link
  input, timeline, quality dialog, letterbox/pill switcher).
- `Automix`: `ui/player/automix/*` (crossfade visuals, cross-deck artwork
  stage, popup, telemetry). Android DSP automix is P3; RN can do a simple
  crossfade with expo-audio if supported.
- `InstrumentalBreakItem`, `QualityGlyphs`, `LyricsShare` (share lyric card),
  `VolumeSlider` (custom slider with icons + % label), `Wav`/waveform.

### Instrumental / lyric share
- `lyricsshare/` — generate a lyric share image/card; preview, style,
  share sheet. RN: `react-native-view-shot` + `expo-sharing` (verify).

---

## 3. Feed components

Files: `ui/feed/*`, `ui/feed/cards/*`.

- **FeedScreen** — pull-to-refresh LazyColumn; section order from
  `DEFAULT_SECTION_ORDER` + user order (`HomeSectionsScreen`) + paged YouTube
  shelves; hidden sections/chips filtered; dedupe shelves by ID; pinned chips
  bar switches feed focus. Sections: greeting header, Infinite Radio hero,
  quick tiles grid, taste strip, pinned chips, spotlight pager, native
  shelves, quick picks, new releases, charts, mixes, jump back in, recent
  albums, top artists, heavy rotation, because-you-listen-to, fresh finds,
  podcast shows, community/Spotify shelves.
- **ExpressiveGreetingHeader** — greeting by time of day, account avatar
  (opens account menu), username one line, search/discover actions.
- **InfiniteRadioHero** — large gradient hero card to start radio; loading
  skeleton variant.
- **QuickTilesGrid / QuickTileCard** — 2×2 rounded tiles (e.g. Shuffle All,
  Radio, Downloads, Wrapped, etc.); press scale; skeleton.
- **TasteStrip** — horizontal mini chips summarizing listened genres/artists.
- **PinnedChipsBar** — horizontal pill chips (e.g. Focus, Energize, Chill)
  filter/pivot the feed; selected chip active state; scrollable.
- **SpotlightPager** — horizontal pager of hero cards with parallax art and
  page indicators; auto-advance optional (gated).
- **HomeContainerSection** — 28 dp rounded container wrapping shelves;
  `FeedSectionHeader` with title + see-all action + overflow.
- **CardTiles (`FeedCards.kt` / `cards/`)**
  - `ShelfSquareCard` / `SquareItemCard` — square cover, 2-line text block.
  - `ShelfWideCard` / `WideItemCard` — 16:9 cover.
  - `ShelfFeaturedCard` / `FeaturedItemCard` — wide featured with subtitle.
  - `ShelfCommunityPlaylistCard` / `CommunityItemCard` — collage cover,
    tint, songs preview, loading rows, "Community" badge.
  - `ShelfPodcastEpisodeCard` / `PodcastEpisodeItemCard` — episode progress,
    long-title support, play button.
  - `FeedMediaRow` / `FeedMediaCard` / `FeedPlaylistCard` / `RecentTrackCard`
    / `ChartTrackCard`.
  - `CardArtwork`, `CardTextArea`, `CardTitle`, `CardInfoLine` — shared
    primitives; `rememberCardDimensions` computes sizes from screen width
    per `CardTokens`.
  - `ShelfCardSkeletons` — square/wide/community shimmer rows.
  - `PodcastHeroBackground`, `rememberCommunityPlaylistTint`,
    `HomeCardVariant`.
- **FeedComponents**: `FeedLoadingSkeleton`, `FeedFooter`, `FeedEmptyState`.
- **FeedPlaylistDetailScreen** — playlist/album-style detail reached from
  feed cards (`feed_playlist/{playlistId}`): header art, play button, track
  list, description; uses `PlaylistContent`.
- **CommunityDiscoverShelf** — community playlist discovery shelf.
- RN: FlashList with `getItemType` per section; horizontal FlashList for
  card rows; `FeedCard` variants; skeletons as placeholders; image prefetch
  for first screens.

---

## 4. Home (Stats) components

Files: `ui/home/*`.

- **HomeScreen** — pull-to-refresh; collapsing header (`CollapsingStatsHeader`)
  with profile/avatar/name and summary; `StatsCard` hero (animated enter:
  fadeIn + expandVertically 400 ms; count-up stats via low-stiffness spring,
  recompose only when integer changes); `PodiumSection` (top artists/albums
  cards); listening time (`LiveListenTimer`); history/mixes shelves; sort
  options; date header rows (`DateHeaderRow`); `ProfileAvatar`; `MixHeader`.
- **HomeScreenHeader**: `HeaderRow`, `ProfileAvatar`, `LiveListenTimer`,
  `MixHeader`, `SortOption`, `DateHeaderRow`.
- **HomeScreenStats**: `PodiumSection`, `PodiumSectionTitle`,
  `ArtistPodiumCard`, `AlbumPodiumCard`, `StatsCard`, `StatPill`,
  `StatsCompactRow`, `CompactStat`, `rememberAnimatedCount`,
  `formatPlays`.
- **StatsCollapse**: `rememberStatsHeaderCollapse`, `CollapsingStatsHeader` —
  scroll-driven header collapse (height/padding to compact bar, title fade,
  spring expand).
- **HomeListeningTime**: local listening time aggregator for the header.
- RN: FlashList sections; Reanimated scroll handler for collapse; count-up
  via `useDerivedValue` + text or throttled state.

---

## 5. Playlist / Library components

Files: `ui/playlist/*`.

- **PlaylistScreen** — top app bar with sort menu; iOS segmented filter
  track (`ALL`, `LIKED`, `GENERATED`, `YTMUSIC`, `SPOTIFY`, `IMPORTED`,
  `PINNED`); 48 dp search field; grid/list toggle (44 dp); hero cards row
  (`LibraryHeroCard`, `DownloadsHeroCard`, `LocalSongsHeroCard`); user
  playlists (`PlaylistCard` with cover collage, name, count, pin state,
  overflow menu), Spotify playlists (`SpotifyPlaylistCard`), YouTube
  playlists; create playlist FAB/button; pull-to-refresh; sort modes
  newest/oldest/name/track count.
- **PlaylistCards**: press scale, long-press menu, covers, badges.
- **PlaylistDetailScreen** — hero header (collage cover, title, count,
  duration, owner, play/shuffle buttons, overflow: pin, export, rename,
  delete), `NativeTrackRow` list with drag/reorder? (playlist edit),
  swipe actions, search within playlist?; export sheet
  (`PlaylistExportSheet`), add-to-playlist flows.
- **LocalMusicHub** — local device music: permission card, sources bottom
  sheet, storage/source import status, tabs (songs/albums/artists/playlists),
  search field, sort pill, grid/list toggles, selection mode with
  `LocalSelectionActionChip`, batch add to offline playlist, track rows with
  artwork, album/song grids, empty states.
- **PlaylistComponents**: `CountPill`, `LoadingState`, `EmptyState`.
- **PlaylistTrackRows**: shared track row styling.
- RN: FlashList grid via `numColumns`; segmented controls; `expo-media-library`
  for local audio (permission flow); local playback via expo-audio. Local
  library scanning is P1/P2 — core playlists and downloads come first.

---

## 6. Search components

Files: `ui/search/*`.

- **SearchScreen** — top search field (48 dp, 12 dp corners, single line,
  focus ring, clear button, voice/recognition entry?); back; suggestions
  with highlighted matched text (`SuggestionRow`, `buildHighlightedSuggestion`
  + `suggestionThumbnailUrl` for artwork), recent searches (`RecentSearchRow`
  with icon/artwork and remove), `SearchFilterPills` (All / Songs / Videos /
  Albums / Playlists / Artists / Podcasts — horizontal scroll), results
  `SearchResultRow`, `TopResultCard` (big card for top hit), sections for
  top result + songs + albums + playlists + artists; infinite scroll
  pagination; empty/no-results states; `AnimatedVisibility` for recent/
  suggestions.
- RN: FlashList sections; debounced query (250–300 ms) + TanStack Query;
  search history in MMKV/SQLite; filter chips from the token system.

---

## 7. Discover, Genres, Moods, New Releases, Podcasts

- **DiscoverScreen** (`ui/discover/`): loading skeleton cards with shimmer
  brush; vertical list of `DiscoverCard` (artwork + title + subtitle + play
  action); pull-to-refresh?; empty/error.
- **GenresScreen** (`ui/genres/`): bar-chart list of genres (`GenreBarRow`
  with proportional bar), period dropdown (e.g. 4 weeks / 6 months / year),
  tap → `GenreDetailSheet` with tracks (`GenreTrackRow`); `GenreExplorer`
  global pending-genre bridge.
- **Moods** (`ui/moods/`): `HomeMoodsSection` on home; `MoodsScreen` mosaic
  (`MoodMosaic`, `MoodMosaicTiles`, `MoodMosaicTile`, `MoodMosaicPattern`,
  tile colors/sizing) with non-uniform tile pattern sized to labels;
  `MoodsCategoryScreen` list of playlists/albums; loading messages.
- **NewReleases** (`ui/newreleases/`): new release albums list/grid with
  filter; reachable from feed/home and notifications.
- **Podcasts** (`ui/podcast/`): `PodcastsScreen` (disabled state when not
  connected to YouTube, shelf sections), `PodcastShowScreen` (header art,
  subscribe/play latest, episode list), `PodcastShowArtwork`, `PodcastShowCard`,
  `PodcastShowRow`, `PodcastEpisodeRow` (progress, duration, play).

---

## 8. Album, Artist, Listening Stats

- **AlbumDetailScreen** (`ui/album/`): hero header (full-bleed artwork/color),
  album title/artist/year, play/shuffle/download, track list, more-by-artist
  cards (`AlbumCard`), share. `AlbumViewModel`.
- **ArtistDetailScreen** (`ui/artist/`): hero header with artist image/name,
  play/shuffle/follow, top tracks, albums row, singles/EPs, similar artists,
  about; `ArtistDetailCards`, `ArtistViewModel`.
- **ListeningStatsScreen** (`ui/stats/`): overview count tiles (songs,
  artists, albums, listening time), `ListeningStatsBarChart` (animated bar
  timings, tap to inspect), `DonutConcentrationChart` (animated donut),
  `HourlyRhythmChart`, expandable period/sections, top lists, history CSV
  export/settings; `ListeningStatsComponents`, `ListeningStatsModels`,
  `ListeningStatsViewModel`.
- RN: charts with Skia or victory-native (verify SDK 58 compatibility);
  simple animated bars don't need a chart library — Skia gives best perf.

---

## 9. Settings components

Files: `ui/settings/*` (41 files). See `04` §5.7 for the full screen map.

- **SettingsScreen** — top app bar with search; searchable settings index
  (`SettingsSearchIndex`, `FuzzyMatcher`); category grid/list at top
  (Audio & Playback, Appearance & Visuals, YouTube & Sync, Spotify,
  Scrobblers, Library & Content, Data & Storage, About & System); sections
  with `SectionLabel`, `SettingsGroup`, `IconBadge`, `SettingsToggleCard`
  (switch + title + subtitle, animated thumb/colors), `SettingsActionCard`
  (chevron/value), sliders (`rheosonSliderColors`), dialogs/sheets for every
  multi-choice setting (see `SettingsDialogs.kt`: lyrics provider, auto-hide,
  recommendation source, stats provider, translation language, seekbar
  style with live previews, now-playing background/monet/design pickers,
  quality pickers, USB/DSD/loudness/clarity dialogs).
- **SettingsCommonComponents**: `SettingsGroup` (28 dp container, grouped
  rows), `SectionLabel` (label style, 16 dp side padding), `IconBadge`
  (36–40 dp circle/rounded, semantic container colors), press scale,
  switch/slider color helpers, `SettingsToggleCard`, `SettingsActionCard`.
- **SettingsAppearanceSection**: `AccentPresetGrid`, `PaletteTilePreview`,
  `ColorTile`, theme mode selector, app icon selector, font/bold/dynamic
  toggles, AMOLED, liquid glass, MD3 nav bar, hide tabs, UI haptics.
- **SettingsAboutSection**: `AppIconSelectorCard`, `ThemeModeSelectorCard`,
  `MoreFromUsCard`, `AboutCard` (version, build, update check, source,
  licenses).
- **SettingsAccountsSection**: `YouTubeAccountRow`, `SpotifyAccountRow`,
  `LastFmIntegrationCard`; account sheets (`SettingsYouTubeSheets`).
- **SettingsAudioSection**: quality pickers (streaming / Wi-Fi / mobile /
  downloads, Atmos/Hi-Res labels), automix, crossfade row with duration
  badge + scale, music haptics controls, autoplay/radio, pause on zero
  volume, persistent shuffle, stop on recents, battery warning, output/
  loudness (bit-perfect, USB driver, buffer, DAC volume, DSD mode, internal
  direct, Qualcomm direct), studio clarity; dialogs for each.
- **SettingsScrobblers / Transfer**: Last.fm, ListenBrainz, Libre.fm cards,
  local history, transfer/sync cards.
- **SettingsEqualizerSheet**: EQ curve graph, bands, presets, name dialog.
- **AutoEq** (`ui/settings/autoeq/`): target list, profile, preamp, filter
  rows, log sliders, response chart, search sheet, PEQ import dialog.
- **SettingsSearchComponents**: search bar, results list, `SearchResultCard`,
  empty state.
- **SettingsYouTubeSheets**: channel sheet, library visibility, sync
  playlists sheet.
- **YouTubeImportSheet**, **YouTubePlaylistImportScreen** (playlist cards,
  preview modal, selection), **SpotifyLoginScreen**, **YouTubeLoginScreen**,
  **ExternalPlaylistImportScreen**, **CookieLoginDialog**,
  **ExcludedSongsScreen**, **HomeSectionsScreen** (reorder/hide home
  sections; drag handles/toggles), **ModulesScreen** (provider modules:
  enable/disable, configure), **DownloadsScreen** (active/finished lists,
  controls, dialogs), **StorageScreen** (cache breakdown, clear cache,
  storage bars), **WearOsSettingsPanel** (P3).
- RN: settings data model + a generated schema list; screens built from
  reusable setting rows; native switches via `@expo/ui` or custom Reanimated
  switch; search over index.

---

## 10. Wrapped components

Files: `ui/wrapped/*`.

- **WrappedRoute / WrappedScreen** — loading/preparation (`WrappedPreparationScreen`),
  empty, error, status button, story host (`WrappedScreen`), debug previews.
- **WrappedHeader** — close button + `HeaderButton`.
- **WrappedFooterNav** — prev/next/share/close, progress segments.
- **MeshBackdrop** — animated mesh gradient background (Skia).
- **RollingNumber** — odometer count-up digits.
- **WrappedArtworkImage** — `WrappedTrackArtwork`, `WrappedArtistPortrait`,
  `PlainArtwork` with palette extraction.
- **ArtworkPalette** (`rememberSlidePalette`) — per-slide palette.
- **Expressive shapes** (`Expressive.kt`): `rank`, `cookie`, `cookie12`,
  `burst`, `flower`, `sunny` shape badges; `SlidePalette`, `SlideColumn`,
  `StatTile`, `ShapeBadge`.
- **SlideParts** — `Pill`, `RankedRow`, `ScrollableSlideColumn`, `RankedSlide`,
  `ArtworkSpotlight`, `CaptionCard`.
- **Slides** (10): `OpeningSlide`, `ListeningTimeSlide`, `MostPlayedSongSlide`,
  `TopSongsSlide`, `TopArtistSlide`, `TopArtistsSlide`, `ListeningHabitsSlide`
  (`ListeningHours`), `ListeningArchetypeSlide`, `ListeningTimeSlide`,
  `YearSummarySlide` (Glass Archive / feature tiles), `FinalVerdictSlide`
  (`CharacterPortrait`), plus `WrappedIntroSlide` (`IntroMark`, `IntroTitles`).
- **WrappedShareCard** — share image builder.
- **Data/state**: `WrappedModels`, `WrappedMockData`, `WrappedPalettes`,
  `WrappedSoundtrack`, `WrappedStoryController`, `WrappedViewModel`,
  `WrappedMotionSpec`, `WrappedTimeMath`, `WrappedTheme`, `WrappedTypography`.
- RN: Reanimated + Skia; 10 slide components; story state machine in a store;
  share via `react-native-view-shot`; per-slide palettes from artwork.

---

## 11. Track menus, dialogs and sheets

Files: `ui/common/Track*.kt`, `ui/common/ExpressiveSelectionSheet.kt`,
`ui/player/AddToPlaylistDialog.kt`, `ui/player/*Dialog*.kt`,
`ui/settings/SettingsDialogs.kt`.

- **TrackContextMenuSheet** — bottom sheet for any track: header (artwork,
  title, artist), Start Mix card, quick actions (like, download, queue,
  add to playlist, share), action rows (go to artist/album, sleep timer?
  lyrics, details, exclude from recommendations, etc.), redesigned vs
  classic content (`TrackMenuRedesignedContent`, `TrackMenuClassicContent`),
  download states (`DownloadMenuAction`), view models.
- **TrackDetailsSheet** — metadata + stats cards (`StatCard`, `DetailRow`).
- **TrackMiniTraySheet** — mini tray for quick add-to-queue etc.
- **ExpressiveSelectionSheet / ExpressiveModalSheet** — generic selection
  sheet with segmented groups and selection indicator; scrim 0.52; max
  width 640 dp.
- **ExpressiveSelectionSheet** rows support icons, labels, subtitles,
  check states, animated selection.
- **AddToPlaylistDialog** — search, playlist list, duplicate badges, create
  new, quick offline playlist.
- **TrackMiniTraySheet**, **TrackMenuViewModels**.
- **SettingsDialogs**: `LyricsProviderDialog`, `LyricsAutoHideDialog`,
  `RecommendationSourceDialog`, `StatsProviderDialog`,
  `TranslationLanguageDialog`, `SeekbarStyleDialog` (with live preview cards:
  `SeekbarStyleLiveCard`, `LiveDefaultSeekbarPreview`,
  `LiveWavySeekbarPreview`, `LiveWaveformSeekbarPreview`),
  `NowPlayingBackgroundDialog`, `NowPlayingMonetDialog`,
  `NowPlayingDesignDialog`.
- **Lyrics dialogs**: `LyricsOffsetDialog`, `LyricsSizeDialog`,
  `LyricsStyleDialog`, `LyricsSourceDialog`, `LyricsOptionsMenu`.
- **Download dialogs**: `DownloadsDialogs`, `DownloadsCards`,
  `DownloadsControls`, `DownloadsLists`.
- **Account / import sheets**: `CookieLoginDialog`, `YouTubeImportSheet`,
  `YouTubeChannelSheet`, `YouTubeLibraryVisibilitySheet`, `SyncPlaylistsSheet`.
- **Share**: `lyricsshare/*` card builder.
- RN: use a single `Sheet` primitive (custom or `@gorhom/bottom-sheet`),
  one `Dialog` primitive, one `ActionSheet` builder. Keep gestures and
  scrim identical across every sheet.

---

## 12. Other screens' components

- **LoginScreen** (`ui/auth/LoginScreen.kt`): app title/logo, description,
  primary "Continue with YouTube", secondary "Continue as guest" + one-line
  guest description, "Restore backup" (file picker), downloads link,
  error text; no Clerk/email/password — Android is account-free.
- **CompanionScreen** (`ui/companion/`): desktop remote (pair code, send
  session / import library from a Rheoson desktop server); P3.
- **JamScreen** (`ui/jam/`): Listen Together room — room code/link join,
  host/guest controls, queue (`JamUpNext`), stations (`JamStationsList`),
  notices (`JamNoticeBanner`), chat with `ReplyQuote`/`ReplyPreviewBar`,
  cooldown hint, host action buttons; `RheosonJamSheet`. P2.
- **Recognition** (`ui/recognition/`): `MusicRecognitionButton` (mic),
  `RecognitionSheet`, `RecognitionActionTile`, `PulsingMic`; P2.
- **Support** (`ui/support/`): `SupportPromptHost` periodic prompt,
  `SupportCard` (hero, staggered items, donation options, crypto addresses,
  close), `SupportCompactCard`, `SupportBackdrop`; `SupportLinks`. P2.
- **Update** (`ui/update/`): `AppUpdateDialog`, `ReleaseNotesText`; check
  updates / download APK flow. In RN use store updates or EAS Update; dialog
  only if self-hosted update check used (P2).
- **Modules** (`ui/settings/ModulesScreen.kt`): HTTP addon modules (provider
  modules): enable/configure; P3.
- **Storage/Downloads**: see §9.
- **Genres/Moods/etc.**: see §7.

---

## 13. Reusable RN component list (build order)

**P0 — build first**
1. `ThemeProvider`, `useTheme`, `AppText`
2. `Icon` (SF Symbols / vectors)
3. `PressableScale` (haptic + spring)
4. `Group`, `GroupRow`, `GroupIconBadge`, `groupShape`
5. `SegmentedTrack`, `SegmentChip`, `TabChip`
6. `ScreenHeader` (`ExpressiveHeader` equivalent)
7. `Artwork`, `PlaylistCover`
8. `SeekBar`, `SeekTime`, `SeekTimePill`
9. `MiniPlayer`, `AnimatedPlayPauseIcon`
10. `FullPlayer` shell + `TransportControls` + `NowPlayingTab`
11. `LyricsPanel` (synced + plain + karaoke canvas)
12. `QueuePanel`
13. `Sheet`, `Dialog`, `ContextMenu`
14. `EmptyState`, `ErrorState`, `Skeleton`, `Shimmer`
15. `SheetMenuRow`, `ToggleRow`, `SliderRow`
16. `FeedCard` variants (square/wide/featured/community/episode)
17. `PlaylistRow` / `TrackRow`
18. `SearchField`, `FilterPills`
19. `Chip`, `Pill`, `IconButton`
20. `Toast` / `Notice` (with Undo)

**P1 — next**
- `GlassSurface` + `headerGlassWash`
- `CollapsingHeader`
- `StatsCard`, `PodiumCard`, charts (Skia)
- `SwipeToQueue` row wrapper, swipeable queue rows, drag reorder
- `LocalMusicHub` pieces, `Downloads` pieces
- `Wrapped` slide kit (`MeshBackdrop`, `RollingNumber`, `ShapeBadge`)
- `NowPlayingMiniLyrics`, lyric style/size/offset dialogs
- `EqualizerCurve` (visual only; DSP P3)
- `SearchSuggestions`, `TopResultCard`
- `MoodMosaic`, `GenreBarRow`
- `ConnectivityBanner`, offline state

**P2/P3 — defer**
- Canvas / synced video players, automix visuals, signal path, cast row,
  Wear OS panel, Android Auto, widgets, USB/DSR dialogs (hide native-only
  settings in RN; do not show dead controls), Jam, recognition, companion,
  support cards, self-update dialog.

**Rule:** never show a setting whose feature is not implemented in the RN
app. Hide or mark "Not available on this build" instead of shipping a dead
control (the Android settings screen follows the same rule: every toggle has
an honest live consumer).
