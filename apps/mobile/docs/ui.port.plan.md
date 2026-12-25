# UI Port Plan (Engine-Free)

Phases 4 to 10 build the Android screens, cards, sheets, and overlays in React Native before the audio engine in Phase 11. That lets us test each engine through the real UI when it lands. The original phase order is kept; UI phases moved ahead of engine work.

Android stays the source of truth for layout, copy, and behavior. The port uses the mobile design tokens and shared primitives already in `src/theme/` and `src/components/`.

**Rules for the UI phases**

- Do not touch the C++ audio engine, DSP, EQ, or USB driver.
- Do not rewrite stream extraction in TypeScript.
- Screen code calls hooks and interfaces only. Stub engines sit behind the existing contracts.
- No dead controls. Show only actions that work in the current build.
- Every screen has loading, empty, error, and offline states where they apply.
- Update tests and run typecheck, lint, tests, and export at each save point.

---

## 1. Screen and overlay map

Status values: **done**, **in progress**, **placeholder**, **todo**, **deferred**.

| Area | Android source (`apps/android/.../ui/`) | Mobile target | Status |
| --- | --- | --- | --- |
| Shell and tabs | `shell/MainShell.kt`, `navigation/NavGraph.kt` | `src/app/(tabs)/_layout.tsx`, `src/components/layout/AppTabBar.tsx` | done |
| Root boot and overlays | `ui/player/PlayerHost.kt` | `src/app/_layout.tsx`, `src/components/layout/PlayerOverlaySlot.tsx` | done shell |
| Login and restore | `auth/LoginScreen.kt` | `src/app/login.tsx`, `src/features/auth/LoginScreen.tsx` | todo |
| Feed | `feed/FeedScreen.kt`, `feed/FeedCards.kt`, `feed/FeedShelves.kt`, `feed/cards/*` | `src/features/feed/FeedScreen.tsx`, `src/features/feed/components/*`, `src/components/media/ShelfCard.tsx` | done |
| Search | `search/SearchScreen.kt`, `search/TopSongBackground.kt` | `src/features/search/SearchScreen.tsx`, `src/components/media/TrackRow.tsx` | done |
| Stats tab (Home) | `home/HomeScreen.kt`, `home/HomeScreenHeader.kt` | `src/features/stats/StatsScreen.tsx` | placeholder |
| Library tab | `playlist/PlaylistScreen.kt` | `src/features/library/LibraryScreen.tsx` | placeholder |
| Mini player | `player/MiniPlayer.kt` | `src/features/player/MiniPlayer.tsx` | done |
| Full player | `player/FullPlayer.kt`, `player/NowPlaying*.kt`, `player/QueuePanel.kt` | `src/features/player/FullPlayer.tsx`, `src/features/queue/QueuePanel.tsx` | done |
| Player sheets | `player/AudioControlsSheet.kt`, `player/SleepTimer.kt`, `common/TrackContextMenuSheet.kt` | `src/features/player/SleepTimerSheet.tsx`, `src/features/player/TrackMenuSheet.tsx` | in progress (sleep timer and track menu done; audio controls later) |
| Playlist detail | `playlist/PlaylistDetailScreen.kt` | `src/features/playlists/PlaylistDetailScreen.tsx` | todo |
| Feed playlist detail | `feed/FeedPlaylistDetailScreen.kt` | `src/features/playlists/FeedPlaylistDetailScreen.tsx` | todo |
| Artist detail | `artist/ArtistDetailScreen.kt`, `artist/ArtistDetailCards.kt` | `src/features/discovery/ArtistDetailScreen.tsx` | todo |
| Album detail | `album/AlbumDetailScreen.kt` | `src/features/discovery/AlbumDetailScreen.tsx` | todo |
| Discover | `discover/DiscoverScreen.kt` | `src/features/discovery/DiscoverScreen.tsx` | todo |
| Genres and moods | `genres/GenresScreen.kt`, `genres/GenreExplorer.kt`, `moods/Moods*.kt` | `src/features/discovery/GenresScreen.tsx`, `src/features/discovery/MoodsScreen.tsx` | todo |
| New releases | `newreleases/NewReleasesScreen.kt` | `src/features/discovery/NewReleasesScreen.tsx` | todo |
| Podcasts | `podcast/PodcastsScreen.kt`, `podcast/PodcastShowScreen.kt` | `src/features/discovery/PodcastsScreen.tsx`, `src/features/discovery/PodcastShowScreen.tsx` | todo |
| Listening stats | `stats/ListeningStatsScreen.kt` | `src/features/stats/ListeningStatsScreen.tsx` | todo |
| Wrapped | `wrapped/WrappedScreen.kt` | `src/features/wrapped/WrappedScreen.tsx` | todo |
| Settings | `settings/SettingsScreen.kt` and section files | `src/app/settings/index.tsx`, `src/features/settings/SettingsScreen.tsx` | todo |
| Downloads and storage | `settings/DownloadsScreen.kt`, `settings/StorageScreen.kt` | `src/features/downloads/DownloadsScreen.tsx`, `src/features/settings/StorageScreen.tsx` | todo |
| Home sections and exclusions | `settings/HomeSectionsScreen.kt`, `settings/ExcludedSongsScreen.kt` | `src/features/settings/HomeSectionsScreen.tsx`, `src/features/settings/ExcludedSongsScreen.tsx` | todo |
| Imports and connections | `settings/ExternalPlaylistImportScreen.kt`, `settings/YouTubePlaylistImportScreen.kt`, `settings/YouTubeLoginScreen.kt`, `settings/SpotifyLoginScreen.kt` | `src/features/imports/*`, `src/features/settings/connections/*` | todo |
| Share lyric cards | `player/lyricsshare/SelectLyricsScreen.kt`, `SharePreviewScreen.kt` | `src/features/lyrics/ShareLyricsScreen.tsx` | todo |
| Jam | `jam/JamScreen.kt` | `src/features/jam/JamScreen.tsx` | deferred |
| Companion, modules, AutoEq | `companion/CompanionScreen.kt`, `settings/ModulesScreen.kt`, `settings/autoeq/AutoEqScreen.kt` | not planned for the first pass | deferred |

---

## 2. Save-point order (original phase scopes, reordered)

| Phase | Save-point tags | Scope | Exit check |
| --- | --- | --- | --- |
| 4 — Feed and search | `v3.6.4.x` | `.1` Audit, shared media cards, Feed shelves from real data, Search songs from real data, loading/error/empty/refresh states. `.2` Feed chips and continuation pages. `.3` Search filter tabs, top result, suggestions, recent searches. `.4` Track menu, add to playlist, Liked Songs. | Feed and search are usable end to end. |
| 5 — Player UI | `v3.6.5.x` | Floating dock and mini player with swipe/expand and play/pause morph; full player with blurred artwork, gesture artwork, scrub seek bar, transport, utility rail; track options sheet; embedded queue tab with save/clear/lock, swipe actions, drag reorder, row menu, and Undo; sleep timer against the stub adapter. | Player opens, seeks, and changes queue state; device playback confirmed in Phase 11. |
| 6 — Lyrics | `v3.6.6.x` | Synced/plain lyrics UI, karaoke renderer, tap-to-seek, offset/size, provider stub, share lyric screens. | Review lyrics smoothness and look with sample/stored lyrics. |
| 7 — Library and playlists | `v3.6.7.x` | Library tab, filters, grid/list, playlist detail, feed playlist detail, create/edit/reorder, pinned items, play and shuffle. | Playlists and likes survive restart. |
| 8 — Stats and history | `v3.6.8.x` | Home/Stats tab, count-up stats, podium, history list, listening charts. | Charts and history match stored data. |
| 9 — Discovery and showcases | `v3.6.9.x` | Login, Genres, moods, new releases, podcasts, artist and album pages, Discover, Wrapped, extra player backgrounds and designs. | Every P0/P1 screen is reachable; visual review against Android. |
| 10 — Finish settings | `v3.6.10.x` | Settings, Storage, Home Sections, Excluded Songs, Imports, connections, honest controls, accessibility, localization, tablets, reduced motion. | No dead controls; audit checklist passes. |
| 11 — Audio engine spike | `v3.6.11.x` | Real audio module, native `StreamResolver`, playback wiring to the built player UI. | **Breakpoint:** go/no-go on a real device build. |
| 12 — Downloads and offline | `v3.6.12.x` | Resumable downloads, download manager UI, offline playback, storage screen, local file import, backup and restore JSON. | **Breakpoint:** check offline and download limits on Android and iOS. |
| 13 — Hardening and preview | `v3.6.13.x` | Performance pass, list/query checks, tests, EAS preview builds. | **Breakpoint:** release candidate review. |
| 14+ — Later | `v3.6.14.x` | Jam, connections, widgets, Live Activities, Auto/CarPlay, Wear, Cast, recognition; Companion, Modules, AutoEq. | Only after core is stable. |
