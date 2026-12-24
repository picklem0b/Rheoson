# 04 — Screens, Routes and Navigation Map

Everything about how screens connect, what each screen contains, which
components it uses, and which features it reaches.

Android reference files:

- `ui/navigation/Screen.kt` — route constants
- `ui/navigation/NavGraph.kt` — all destinations, transitions, kept shell
- `ui/shell/MainShell.kt` — the main shell, account sheet, nav bars
- `ui/player/PlayerHost.kt` — overlays that sit above every screen
- `ui/moods/MoodsRoutes.kt` — extra routes
- Each screen file listed below

---

## 1. Navigation model

Three layers:

```
Root
├── Splash                      (gate: loading → Login or MainShell)
├── Login                       (YouTube sign-in, Guest, Restore backup)
└── MainShell                   (kept mounted; visible under pushed routes)
    ├── Tab 0: FEED             (FeedScreen)
    ├── Tab 1: STATS            (HomeScreen — listening stats/podium/history)
    ├── Tab 2: LIBRARY          (PlaylistScreen — playlists, likes + downloads)
    └── Tab 3: SEARCH           (SearchScreen — search entry point)
    └── Pushed screens on the root stack (slide in from right)
        Search, Discover, Genres, Moods, MoodsCategory, NewReleases,
        Podcasts, PodcastShow, FeedPlaylistDetail, PlaylistDetail,
        ArtistDetail, AlbumDetail, ListeningStats, Wrapped, Settings,
        DesktopRemote, Downloads, Storage, ProviderModules, HomeSections,
        ExcludedSongs, YouTubeImport, YouTubeLogin, SpotifyLogin,
        SpotifyTokenImport, ExternalPlaylistImport, Jam
        (plus AutoEq reached from Settings / player)
    └── Overlays owned by PlayerHost (above all screens):
        MiniPlayer, FullPlayer (Now Playing / Lyrics / Queue tabs),
        sheets/dialogs, track context menu, add-to-playlist,
        DraggableSleepTimerOverlay, DraggableNowPlayingButton,
        DraggableDownloadOverlay, SupportPromptHost, snackbar host
```

- **MainShell is not a stack screen that gets rebuilt**: it stays composed
  under pushed screens (kept shell) and only hides drawing when the full
  player covers it.
- **Pushed screens are wrapped in `PredictiveBackScreen`** so the Android
  predictive back gesture scales/rounds the screen (see `02` §2.4). Each
  screen's own toolbar back button pops directly.
- **Global bridges**: `AppRouteNavigator` (pending app route),
  `GenreExplorer` (open Genres from any track menu),
  `ArtistAlbumNavigator` (Artist/Album drill-down from any screen),
  `FeedNavDecision` (shell async navigation guard). RN: central
  `navigation` helpers + route params.
- **Back rules**: `safePopBackStack` debounce 300 ms, never pop root,
  never pop when no previous entry. The player's only back handler:
  close Player Lyrics first, then close player.
- **Logged out** from Settings → navigate Login and clear MainShell.
  Opening the app with guest mode / YouTube connected / addons enabled /
  signed in goes to MainShell; otherwise Login. Splash waits for stored state
  so Login never flashes.

### 1.1 Route table (Android → Expo Router suggestion)

| Android route | Parameters | Expo Router path (suggested) | P |
|---------------|-----------|------------------------------|---|
| `splash` | — | `src/app/index.tsx` (gate) or root layout gate | P0 |
| `login` | — | `/login` | P0 |
| `main_shell` | — | `/(tabs)` with `index` (Feed), `stats`, `library`, `search` | P0 |
| `search?q=` | `q` | `/(tabs)/search?q=` | P0 |
| `discover` | — | `/discover` | P1 |
| `genres` | — | `/genres` | P1 |
| moods: `moods_groups`, `moods_category` | `browseId`, `params`, `title` | `/moods`, `/moods/category` | P1 |
| `new_releases` | — | `/new-releases` | P1 |
| `podcasts` | — | `/podcasts` | P1 |
| `podcast_show/{showId}` | `showId` | `/podcast/[showId]` | P1 |
| `feed_playlist/{playlistId}` | `playlistId` (string) | `/feed-playlist/[playlistId]` | P0 |
| `playlist_detail/{playlistId}` | `playlistId` (long) | `/playlist/[playlistId]` | P0 |
| `artist_detail/{artistName}?browseId=` | `artistName`, `browseId` | `/artist/[name]?browseId=` | P0 |
| `album_detail/{albumTitle}?artistName=&browseId=` | 3 params | `/album/[title]?artistName=&browseId=` | P0 |
| `wrapped` | — | `/wrapped` | P1 |
| `listening_stats` | — | `/stats` (full stats screen; distinct from Stats tab) | P1 |
| `settings` | — | `/settings` | P0 |
| `storage` | — | `/settings/storage` | P1 |
| `downloads` | — | `/downloads` | P0/P1 |
| `provider_modules` | — | `/settings/modules` | P3 |
| `home_sections` | — | `/settings/home-sections` | P1 |
| `excluded_songs` | — | `/settings/excluded-songs` | P2 |
| `youtube_import` | — | `/settings/import/youtube` | P2 |
| `youtube_login` | — | `/settings/connect/youtube` | P1 |
| `spotify_login` | — | `/settings/connect/spotify` | P2 |
| `spotify_token_import` | — | `/settings/connect/spotify/token` | P2 |
| `external_playlist_import` | — | `/settings/import/external` | P2 |
| `jam?code=` | `code` | `/jam?code=` | P2 |
| `desktop_companion` | — | `/settings/companion` | P3 |
| `autoEq` (from Settings/player) | — | `/eq/autoeq` | P3 (visual only) |
| player (overlay) | — | root overlay, not a route (or `/player` modal) | P0 |

Route argument rules from `Screen.kt`: encode path/query values so names with
`/ ? & #` cannot split routes (`encodeArg` does `Uri.encode` plus replacing
`/ ? & #`). RN: Expo Router `router.push({ pathname, params })` encodes params
automatically; still sanitize `id` params. Use `typedRoutes` (already on).

---

## 2. Navigation graph

### 2.1 Screen connections

```mermaid
flowchart TD
    Splash -->|signed in / guest / YT / addon| Shell[MainShell]
    Splash -->|new user| Login
    Login -->|YouTube sign in| YTLogin[YouTubeLogin]
    Login -->|Guest| Shell
    Login -->|Restore backup| BackupFile[(JSON backup file)]
    Login --> Downloads

    subgraph Shell[MainShell — 4 tabs + bottom nav]
        Feed[Feed tab]
        Stats[Stats tab]
        Library[Library tab]
        Search[Search tab]
    end

    Feed -->|greeting avatar/menu| AccountSheet
    AccountSheet --> Settings
    AccountSheet --> Wrapped
    AccountSheet --> Jam
    AccountSheet --> ListeningStats
    AccountSheet --> Cast[Cast picker - P3]
    AccountSheet --> YouTubeLogin

    Feed --> Search
    Feed --> Discover
    Feed --> Genres
    Feed --> NewReleases
    Feed --> Podcasts
    Feed -->|card| FeedPlaylistDetail
    Feed -->|card| PlaylistDetail
    Feed -->|card| ArtistDetail
    Feed -->|card| AlbumDetail
    Feed -->|card| PodcastShow
    Feed -->|card| Downloads
    Feed -->|quick tile| Wrapped
    Feed -->|swipe right on row| Queue[Add to queue]
    Feed -->|long press / 3-dot| TrackMenu[Track context sheet]

    Stats --> ListeningStats
    Stats --> Search
    Stats --> Discover
    Stats --> Genres
    Stats --> Downloads
    Stats --> PlaylistDetail
    Stats --> ArtistDetail
    Stats --> AlbumDetail

    Library -->|playlist card| PlaylistDetail
    Library -->|feed/community card| FeedPlaylistDetail
    Library -->|hero card| Downloads
    Library -->|hero/local tab| LocalHub[LocalMusicHub]
    Library -->|filter/sort/search| Library

    Search --> ArtistDetail
    Search --> AlbumDetail
    Search --> FeedPlaylistDetail

    Discover --> FeedPlaylistDetail
    Discover --> PlaylistDetail
    Discover --> ArtistDetail
    Discover --> AlbumDetail

    Genres -->|genre detail sheet| FeedPlaylistDetail

    NewReleases --> AlbumDetail
    NewReleases --> FeedPlaylistDetail

    Podcasts --> PodcastShow
    PodcastShow -->|episode play| Player[MiniPlayer / FullPlayer]

    PlaylistDetail -->|track tap| Player
    PlaylistDetail -->|artist/album link| ArtistDetail
    PlaylistDetail -->|album link| AlbumDetail
    PlaylistDetail --> TrackMenu
    FeedPlaylistDetail -->|track tap| Player
    ArtistDetail --> AlbumDetail
    ArtistDetail --> ArtistDetail
    AlbumDetail --> ArtistDetail
    AlbumDetail --> AlbumDetail

    Settings --> Downloads
    Settings --> Storage
    Settings --> Modules[ProviderModules - P3]
    Settings --> HomeSections
    Settings --> ExcludedSongs
    Settings --> YTImport[YouTubeImport]
    Settings --> YTLogin
    Settings --> SpotifyLogin
    Settings --> ExtImport[ExternalPlaylistImport]
    Settings --> Jam
    Settings --> Companion[DesktopRemote - P3]
    Settings --> AutoEq
    Settings -->|logout| Login
    YTLogin -->|connected| Settings
    SpotifyLogin -->|connected| Settings
    SpotifyTokenImport --> SpotifyLogin
    ExtImport --> SpotifyLogin
    YTImport -->|import done| back
    ExternalImport -->|import done| back
    HomeSections --> Shell
    Wrapped -->|share| ShareCard[Share sheet]
    Jam -->|shared code/link| Jam
    Downloads -->|plays downloaded| Player
    LocalHub -->|track| Player

    TrackMenu -->|add to playlist| AddPlaylist[AddToPlaylist dialog]
    TrackMenu -->|start mix| Player
    TrackMenu -->|go to artist| ArtistDetail
    TrackMenu -->|go to album| AlbumDetail
    TrackMenu -->|explore genre| Genres

    Player -->|expand| Full[FullPlayer]
    Full --> NP[Now Playing tab]
    Full --> Lyrics[Lyrics tab]
    Full --> Queue[Queue tab]
    NP -->|mini lyrics / open lyrics| Lyrics
    NP -->|swipe up| Queue
    Queue -->|swipe down| NP
    NP -->|track menu| TrackMenu
    NP -->|sheet| Audio[AudioControls]
    Audio --> EQ[Equalizer]
    Audio --> AutoEq
    NP --> SignalPath
    NP -->|artist name| ArtistDetail
    Full -->|minimize| Mini[MiniPlayer]
    Mini -->|swipe up / tap| Full
    Mini -->|swipe down| Stop[Stop playback]
    Mini -->|swipe left/right| NextPrev[Next / Previous]
```

### 2.2 Feature ownership map

| Feature / service | Owned by (screen/overlay) | Reached from |
|-------------------|---------------------------|--------------|
| Playback queue + player | `PlayerHost` (root overlay) | MiniPlayer, any track tap, context menu |
| Lyrics | Full player Lyrics tab + NowPlayingMiniLyrics / PlayerLyrics | Player controls, track menu |
| Search | SearchScreen | Search tab; Feed/Stats headers later |
| Feed shelves + community | FeedScreen | Tab 0 |
| Listening stats / history | HomeScreen + ListeningStatsScreen | Tab 1, account sheet |
| Playlists (user, generated, Spotify, YouTube, Liked) | PlaylistScreen + PlaylistDetailScreen | Tab 2, feed cards, search |
| Local music hub | LocalMusicHub (inside Playlists tab) | Tab 2 / local hero |
| Downloads | DownloadsScreen + download overlay | Settings, Library, feed card, overlay |
| Import (YT/Spotify/external/CSV) | YouTubeImport, ExternalImport, SpotifyLogin | Settings |
| Wrapped | WrappedRoute | Account sheet, feed tile, stats |
| Jam | JamScreen / RheosonJamSheet | Account sheet, Settings |
| Settings | SettingsScreen + sub-screens | Account sheet |
| Appearance / themes | AppearanceSheet + ThemeProvider (global) | Feed header, Settings later |
| Master search / voice recognition | RecognitionSheet | (player/search surfaces) |
| Cast | Cast framework (P3) | Account sheet |

---

## 3. App-level overlays

### 3.1 Splash gate (`Splash` / `LaunchGateViewModel`)
- Waits for: auth state resolved, session loaded, guest flag, YouTube
  connection, enabled addons. Shows brand splash while waiting.
- Navigates to MainShell (if signed in / guest / YouTube / addon) or Login.
- RN: root layout checks hydrated stores (fonts, settings, session); keeps
  native splash until ready; then `Redirect`.

### 3.2 LoginScreen
- Layout: title "About", description, **Continue with YouTube** (primary),
  **Continue as guest** (outlined) + description, **Restore backup** (outlined,
  file picker, reads JSON), **Downloads** (text button), error text.
- No email/password. Guest mode persists as a local account-free mode.
- YouTube sign-in pops back, then Login forwards to MainShell when gate
  ready. Restore-busy state shows loading.
- RN: same actions; backup picker via `expo-document-picker`; show errors
  inline.

### 3.3 MainShell
- Four tabs (FEED, STATS, LIBRARY, SEARCH) with a custom floating glass dock
  in Phase 2; later phases add the Settings-selected bottom nav variants
  (floating dock / liquid nav / MD3 bar) and optional collapsing chrome.
- Tab history supports back, and each tab keeps its state while pushed screens
  open above the shell.
- The Appearance sheet opens from the Feed header: theme chips (Signature Light,
  Signature Dark, Blue City, Dark Amber; no visible system option), AMOLED on
  dark themes, haptic feedback, and the design gallery link.
- Top-level overlays in shell: account menu (ModalBottomSheet), personalization
  prompt dialog ("Get better recommendations" → YouTube login / don't show
  again / OK), Cast setup, Onboarding/profile picture change.
- Account sheet contents: profile header (avatar with "Change" / "Reset"),
  **Wrapped 2026** gradient card ("Your year in music"), **Settings**, **Jam
  (Listen Together)**, **Listening stats**, **Cast** (stream to TV/speaker),
  etc. Grouped surfaces (top/middle/bottom shapes).
- Feed tab header: greeting + username + avatar (opens account sheet),
  search, discover; quick tiles; feed sections (`04` §4.1).
- Stats tab: header + collapsing stats summary, podium, history.
- Playlists tab: library hero cards, filter track, search, sort, list/grid.
- RN: `(tabs)/_layout.tsx` uses Expo Router Tabs with `AppTabBar`; shared
  overlays sit in the root layout.

### 3.4 Phase 2 shell chrome
- Root `_layout.tsx` holds the native splash until fonts and the settings store
  hydrate, then mounts providers, the stack, `PlayerOverlaySlot`, and
  `OfflineBanner`.
- `OfflineBanner` floats below the status bar when `expo-network` reports no
  connection or unreachable internet; it respects reduced motion.
- `PlayerOverlaySlot` is an absolute-fill, `pointerEvents="box-none"` host above
  the navigator for the future MiniPlayer and FullPlayer.
- `/gallery` remains a pushed route above the tabs, reachable from the
  Appearance sheet.

---

## 4. Screen specifications

Each entry: **purpose → layout top-to-bottom → components → features/actions
→ states → navigation out → motion → RN note**. (Numbered by priority group.)

### 4.1 Feed tab (P0)
**Purpose:** home discovery feed of shelves and personal picks.

**Layout:**
1. Greeting header: time-of-day greeting, username (one line), avatar
   (opens account sheet), search icon, discover icon.
2. Infinite Radio hero (gradient card; loading skeleton).
3. Quick tiles grid (feature shortcuts; skeleton).
4. Taste strip.
5. Pinned chips bar (horizontal; filters feed focus).
6. Spotlight pager (if any).
7. Shelf sections (in user order + hidden settings): each is a 28 dp
   rounded container with header + horizontal card row or list; includes
   YouTube shelves, quick picks, new releases, charts, mixes, jump back in,
   recent albums, top artists, heavy rotation, because-you-listen-to, fresh
   finds, podcasts, community playlists (+ sign-in prompt card when
   disconnected).
8. Feed footer (error/retry, pagination loading), bottom clearance.

**Components:** `FeedScreen`, `ExpressiveGreetingHeader`,
`InfiniteRadioHero`, `QuickTilesGrid`, `TasteStrip`, `PinnedChipsBar`,
`SpotlightPager`, `HomeContainerSection`, `FeedSectionHeader`, `Shelf*Card`,
`CommunityDiscoverShelf`, `FeedLoadingSkeleton`, `FeedFooter`,
`FeedEmptyState`, skeletons.

**Actions/features:** pull-to-refresh; card tap → detail; long-press/3-dot
→ TrackContextMenu; swipe right row → add to queue; chips pivot; quick tiles
open Wrapped/Downloads/Radio/etc.; YouTube login from card; section hiding
from Settings > Home sections; dedupe and order logic (`FeedSectionOrder.kt`);
infinite scroll pagination; feed keeps sections while refreshing
(`retainFeedSections`).

**Motion:** pull-to-refresh indicator; shimmer skeletons; card press;
swipe-to-queue; sheet open; pager parallax; no auto-playing video loops.

**RN:** FlashList with item types; nested horizontal FlashLists; memoized
cards; `expo-image` prefetch; TanStack Query for feed data; no re-render of
all rows on chip change (keys + selectors).

### 4.2 Stats / Home tab (P0)
**Purpose:** personal listening summary, podium and history.

**Layout:** collapsing header (avatar, name, live listening timer);
`StatsCard` hero (animated count-up: plays, minutes, artists, albums, streak
or similar; fades/expands 400 ms); `PodiumSection` (top artists/albums cards,
podium title); compact stat row; history/mixes shelves; sort options/date
headers where present; bottom clearance.

**Components:** `HomeScreen`, `CollapsingStatsHeader`, `StatsCard`,
`PodiumSection`, `ArtistPodiumCard`, `AlbumPodiumCard`, `StatPill`,
`StatsCompactRow`, `LiveListenTimer`, `ProfileAvatar`, `MixHeader`,
`SortOption`, `DateHeaderRow`, `HomeScreenShelves`.

**Actions:** pull-to-refresh; open ListeningStats; open playlist/artist/album;
open Search/Discover/Genres/Downloads; tap stats → stats screen; local
listening timer updates.

**Motion:** scroll-driven collapse; count-up spring; card expand/fade on
mount.

**RN:** FlashList with sticky/collapsing header via Reanimated scroll;
count-up via derived value; keep tab mounted.

### 4.3 Playlists / Library tab (P0)
**Purpose:** all playlists (user + generated + imported), local music,
downloads, Liked Songs.

**Layout (top→bottom):** header ("Library" + search/discover actions?);
segmented filter track (`ALL`, `LIKED`, `GENERATED`, `YTMUSIC`, `SPOTIFY`,
`IMPORTED`, `PINNED`); search field (48 dp); sort row (pill + menu: newest,
oldest, name, track count) and grid/list toggle (44 dp); hero cards row
(Library, Downloads, Local Songs); Spotify playlists section; user playlists
grid/list; create playlist action.

**Components:** `PlaylistScreen`, `IosSegmentedChipRow/Chip`, `PlaylistCard`,
`LibraryHeroCard`, `DownloadsHeroCard`, `LocalSongsHeroCard`,
`SpotifyPlaylistCard`, `PlaylistCover`, `LocalMusicHub` + components.

**Local hub (P1):** inside Library; permission card → sources sheet; import
status; tabs (Songs/Albums/Artists/Playlists) as soft-tint chips; search;
sort pill; grid/list; selection mode; batch add to offline playlist; local
track/album/artist views; empty state.

**Actions:** filter/search/sort; open playlist; pin/unpin; create playlist;
open downloads; open local; open spotify connect/picker; refresh.

**Motion:** filter pill selection; menu; grid/list transition (no layout
thrash); press states; skeleton cards.

**RN:** FlashList `numColumns`; keep playlist list virtualization; local
scanning via `expo-media-library` (P1/P2).

### 4.4 Search (P0)
**Purpose:** top-level search across songs, videos, albums, playlists,
artists, podcasts.

**Layout:** back + search field (focused, clear, auto-focus?); filter pills
row; when empty query: recent searches + suggestions; when typing:
suggestions with highlighted text; when submitted: TopResultCard +
sectioned results (songs, videos, albums, playlists, artists, podcasts) +
pagination footer; no-results/empty/error states.

**Components:** `SearchScreen`, `SearchFilterPills`, `SuggestionRow`,
`RecentSearchRow`, `TopResultCard`, `SearchResultRow`, `TopSongBackground`
(row artwork glow background).

**Actions:** debounce suggestions; filter switches; submit; tap result →
detail/play; clear; remove recent.

**RN:** query state + TanStack Query; FlashList sections; highlight text
with nested Text; persist recent searches.

### 4.5 Discover (P1)
**Purpose:** editorial/recommended discovery cards.
**Layout:** header back + title; loading skeleton cards (shimmer); list of
`DiscoverCard` (cover, title, subtitle, play); error/retry.
**Actions:** play/open item; pull-to-refresh.
**RN:** FlashList + TanStack Query.

### 4.6 Genres (P1)
**Purpose:** genre exploration by listening time.
**Layout:** header back + title; period dropdown (right); bar-chart list
(`GenreBarRow`: label, proportional bar, value); tap → `GenreDetailSheet`
(tracks list) → play/add.
**Components:** `GenresScreen`, `PeriodDropdown`, `GenreBarRow`,
`GenreDetailSheet`, `GenreTrackRow`.
**Notes:** bars animate width on enter; `GenreExplorer` allows opening this
screen from any track menu.
**RN:** `GenreBarRow` with Reanimated width animation (scaleX transform, not
layout); sheet.

### 4.7 Moods (P1)
**Purpose:** mood/genre categories from YouTube Music.
**Layout:** `MoodsScreen` header + `MoodMosaic` (patterned mosaic tiles);
`MoodsCategoryScreen` header + playlist/album list; loading/empty.
**Components:** `MoodsScreen`, `MoodsCategoryScreen`, `MoodMosaic`,
`MoodMosaicTile`, `HomeMoodsSection`.
**Actions:** tap tile → category; tap item → playlist/album; play.
**RN:** tile pattern algorithm from `MoodMosaicPattern`; use flex/absolute
layout with memo; press scale.

### 4.8 New Releases (P1)
**Purpose:** new albums/releases list; route from feed and notifications.
**Layout:** header; filter chips?; grid/list of album cards; loading/empty.
**Components:** `NewReleasesScreen`.
**RN:** FlashList grid.

### 4.9 Podcasts (P1)
**Purpose:** podcast shelves and shows.
**Layout:** `PodcastsScreen`: header; disabled state (YouTube not connected)
with connect action; shelf sections (`PodcastShelfSection`) with
`PodcastShowCard`; `PodcastShowScreen`: header art/name/description,
subscribe/open actions, episode list (`PodcastEpisodeRow` with progress,
duration, play), loading/empty.
**RN:** FlashList; playback through the same player (episodes are audio
tracks).

### 4.10 Feed Playlist Detail (P0)
**Purpose:** a YouTube/Spotify/community playlist opened from feed/search.
**Layout:** header (back, cover/hero, title, author, count/duration, play/
shuffle, save/add, more); description; track list; loading/error.
**Components:** `FeedPlaylistDetailScreen`, `PlaylistContent`,
`PlaylistCover`, `TrackRow`.
**Actions:** play/shuffle; save to library; download; track menu; play track.
**RN:** one shared `PlaylistDetail` layout parameterized by source.

### 4.11 Playlist Detail (P0)
**Purpose:** a local/Rheoson playlist (user-created, Liked, generated).
**Layout:** header (collage cover, title editable, count + duration, pin,
play/shuffle, overflow: edit/rename, export, delete); track list
(drag reorder in edit mode?); add tracks; empty state.
**Components:** `PlaylistDetailScreen`, `NativeTrackRow`, `PlaylistTrackRows`,
`PlaylistExportSheet`, `AddToPlaylistDialog`, `TrackContextMenuSheet`.
**Actions:** reorder/remove tracks; rename; pin; export (JSON/CSV/M3U? see
`PlaylistExportSheet`); delete; play.
**RN:** FlashList + drag reorder (edit mode) or per-row up/down. Export via
share sheet/file.

### 4.12 Artist Detail (P0)
**Purpose:** artist page.
**Layout:** hero header (image, name, play/shuffle, more); top tracks list;
albums row; singles/EPs row; similar artists; about; loading/error.
**Components:** `ArtistDetailScreen`, `ArtistDetailCards`, `AlbumCard`,
`TrackRow`.
**Actions:** play/shuffle artist/radio; follow?; open album/artist; track
menu.
**RN:** FlashList with header; collapsing hero optional (P1 polish).

### 4.13 Album Detail (P0)
**Purpose:** album page.
**Layout:** hero (cover, title, artist, year, play/shuffle, download, more);
track list; more-by-artist cards.
**Components:** `AlbumDetailScreen`, `AlbumCard`, `TrackRow`.
**Actions:** play/shuffle/download; open artist/album; track menu.
**RN:** FlashList.

### 4.14 Listening Stats screen (P1)
**Purpose:** deep stats, reachable from account sheet and Home.
**Layout:** header; summary count tiles; period controls; bar chart
(listening over time); donut concentration chart; hourly rhythm chart; top
lists/history sections; maybe history CSV export.
**Components:** `ListeningStatsScreen`, `ListeningStatsBarChart`,
`DonutConcentrationChart`, `HourlyRhythmChart`, `CountTile`,
`ListeningStatsComponents`, `ListeningStatsModels`.
**Motion:** charts animate progress on enter; bar selection.
**RN:** Skia charts; animate on mount only when visible.

### 4.15 Wrapped route (P1)
**Purpose:** yearly recap story.
**Layout:** preparation/loading (artwork download, stats build) → story:
header (progress segments, close), 10 slides (see `02` §13), footer nav.
**Components:** `WrappedRoute`, `WrappedPreparationScreen`,
`WrappedEmptyScreen`, `WrappedErrorScreen`, `WrappedHeader`,
`WrappedFooterNav`, `MeshBackdrop`, `RollingNumber`, slides,
`WrappedShareCard`.
**Actions:** tap/swipe/hold navigation; share; replay; close; soundtrack.
**RN:** full-screen route with hidden tab bar; Reanimated + Skia; disable
screenshots? (no).

### 4.16 Settings (P0)
**Purpose:** one searchable settings screen with sections and sub-screens.
**Layout:** header (back, "Settings", search icon); search field appears when
searching (fuzzy index results with `SettingsSearchIndex`); category grid
cards at top (Audio & Playback, Appearance & Visuals, YouTube & Sync,
Spotify, Scrobblers, Library & Content, Data & Storage, About & System); then
sectioned groups. Rows: toggles, actions (chevron + value/summary), sliders
(e.g. crossfade), dialogs/dropdowns.

**Sub-screens/overlays** (all pushed or sheet):
- **Downloads** — active/finished queues, quality selector, controls
  (pause/resume/cancel/retry), history clear, storage info.
- **Storage** — cache sizes/breakdown, clear cache actions, storage bars.
- **Appearance & Visuals** — theme mode, accent (preset grid, custom color,
  saved presets), dynamic/monochrome, signature theme, AMOLED, liquid glass,
  MD3 nav bar, hide nav tabs, app font, bold font, UI haptics, app icon
  selector, Now Playing (background style, monet source/color, design,
  seekbar style with live previews, mini lyrics, mini player timeline,
  fluid beat sync, liquid glass media, canvas), Lyrics (provider, style,
  size, offset, alignment, auto-hide), Navigation & menus (collapsing nav
  bar, legacy track menu, home sections), Language.
- **Audio & Streaming** — streaming quality (Wi-Fi / mobile: Atmos, Hi-Res
  FLAC, CD, 320 MP3, 96 HE-AAC), download quality, auto-upgrade Hi-Res,
  start behavior (Hi-ResStart fast/direct/never), crossfade duration, automix
  (auto / manual DJ blend seconds), music haptics (availability, mode,
  intensity), autoplay similar songs/radio, pause on zero volume, persistent
  shuffle, stop on recents, battery optimization warning, output & loudness
  (normalization track/album/off, bit-perfect, USB driver, buffer, DAC
  volume mode, DSD mode, internal direct, Qualcomm direct), studio clarity.
  (Native-heavy items are P3 in RN; hide them.)
- **YouTube & Sync** — account connect/logout, channel selection, library
  visibility, 24/7 playlist sync, playback history sync, import playlists.
- **Spotify** — connect (web/token import), Canvas toggle, playlist imports,
  Liked Songs sync.
- **Scrobblers** — Last.fm (API credentials, username, verify, transfer),
  ListenBrainz, Libre.fm, local history.
- **Library & Content** — home sections order/visibility, content sources,
  playlist imports, downloads, exclusions, provider modules (P3), auto-save
  liked, download lyrics, auto download options.
- **Data & Storage** — backup/restore (export/import JSON), cache clearing,
  CSV history export, reset data, storage screen.
- **Experimental** — Liquid glass, canvas, fluid beat sync, etc. (grouped in
  appearance).
- **About & System** — app language, updates (check/download), diagnostics,
  source/licenses, version/build, app icon, theme mode, "More from us".

**Components:** `SettingsScreen`, `SettingsGroup`, `SectionLabel`,
`IconBadge`, `SettingsToggleCard`, `SettingsActionCard`, `SettingsSearchBar`,
`SettingsSearchResultsList`, `SearchResultCard`, `SettingsSearchEmptyState`,
all dialog components in §9 of `03`, `EqualizerSheet`, `AutoEqScreen`.

**RN:** one data-driven settings schema → generates rows + search index;
sub-screens as stack routes; custom switch/slider components; settings store
persisted in MMKV; hide unimplemented native items (honest settings rule).

### 4.17 Auth / connection screens
- **YouTubeLoginScreen** — WebView/browser cookie login (opens YouTube Music
  sign-in, extracts cookies, validates), loading/error/success; returns to
  Settings/Login. RN: `expo-web-browser` auth session + cookie capture is
  hard; P1 with a WebView-based flow (react-native-webview) or defer (P2).
- **YouTubeImport** — paste/select playlist URL, preview, import into local
  playlist, progress, success/error.
- **SpotifyLoginScreen** — web login or manual token entry
  (`openManualEntryInitially`), result callback; **SpotifyTokenImport**.
- **ExternalPlaylistImportScreen** — URL paste (Spotify/YouTube/Apple/etc.),
  preview, select, import, open Spotify login link.
- **ExcludedSongsScreen** — list of excluded tracks, remove/clear.
- **HomeSectionsScreen** — reorder (drag) + hide/show home sections and chips.

### 4.18 Jam screen (P2)
**Purpose:** Listen Together session. Join by code/link (`jam?code=`), host/
guest state, queue (`JamUpNext`), shared stations, chat (messages with
reply quotes, reactions), notices, cooldown, host actions, end/leave.
**Components:** `JamScreen`, `RheosonJamSheet`, `JamExtras` (`JamNoticeBanner`,
`JamStationsList`, `ReplyQuote`, `ReplyPreviewBar`, `HostActionButton`,
`JamUpNext`, `JamCooldownHint`), `RheosonJamViewModel`.
**RN:** needs a realtime transport (WebSocket/Socket.IO) — P2; can reuse
the Rheoson API's jam endpoints if backend used (verify).

### 4.19 Companion / desktop remote (P3)
**Purpose:** pair with Rheoson desktop server to control playback / upload
library. **Defer.**

### 4.20 Player overlays (P0) — detail in `02`/`03`
- **MiniPlayer**: always at bottom above nav when a track is loaded (unless
  "Button Now Playing" mode). See `03` §2.
- **FullPlayer**: three tabs — Now Playing, Lyrics, Playing Queue. Header
  actions change per tab. See `02` §6–§9, `03` §2.
- **Sheets from player**: Audio controls (volume, speed/pitch, EQ/AutoEq,
  haptics), Signal path, Track menu, Track details, Add to playlist, Lyrics
  offset/size/style/source/options, Sleep timer, Share lyric, Synced video,
  Automix popup.
- **Fullscreen video/landscape**: full-screen video stage, landscape two-pane
  player.

---

## 5. Screen → components → features matrix

| Screen | Key components | Features connected |
|--------|----------------|--------------------|
| Login | `LoginScreen` | Guest mode, YouTube login, backup restore, downloads |
| Splash | `LaunchBrand` | Session/gate, settings hydration |
| Feed | `FeedScreen`, greeting, hero, tiles, chips, shelves, cards, skeletons | Feed repo, recommendations, radio, chips, home-section prefs, queue, track menu, search, discover, Wrapped, downloads, YouTube login |
| Stats/Home | `HomeScreen`, collapsing header, stats card, podium, history | Local stats repo, listening timer, history, profile, stats screen, detail screens |
| Playlists | `PlaylistScreen`, segmented filter, cards, `LocalMusicHub` | Playlist repo, pins/sort/search, Spotify lists, YouTube lists, Liked, local music, downloads, create playlist |
| Search | `SearchScreen`, filter pills, suggestions, top result, recent | Search repo, history, filters, recognition? (mic), detail routes, track menu |
| Discover | `DiscoverScreen`, shimmer, `DiscoverCard` | Discover repo, playlists/tracks |
| Genres | `GenresScreen`, period, bar rows, detail sheet | Genre stats repo, period, play, track menu |
| Moods | `MoodsScreen`, mosaic, category | Moods repo, tiles, detail |
| New Releases | `NewReleasesScreen` | New releases repo, notifications |
| Podcasts | `PodcastsScreen`, show screen, episode rows | Podcast repo, subscriptions, player |
| Playlist Detail | `PlaylistDetailScreen`, `NativeTrackRow`, export sheet | Playlist CRUD, reorder, pin, export, download, track menu, add-to-playlist |
| Feed Playlist Detail | `FeedPlaylistDetailScreen` | Remote playlist, save, play, download |
| Artist | `ArtistDetailScreen`, cards | Artist repo, follow, top tracks, albums, related artists |
| Album | `AlbumDetailScreen` | Album repo, play, download, related |
| Listening Stats | `ListeningStatsScreen`, charts | Stats repo, CSV export |
| Wrapped | slides, story controller, share card | Stats, artwork palette, soundtrack, share |
| Settings | groups, toggles, actions, dialogs, search | All settings stores, theme, auth, sync, backups |
| Downloads | download list/cards/dialogs | Download manager, queue, storage |
| Storage | storage screen | Cache manager, downloads |
| Home Sections | `HomeSectionsScreen` | Home layout prefs |
| Excluded Songs | `ExcludedSongsScreen` | Recommendation exclusions |
| Imports | YouTube/Spotify/External/CSV importers | Playlist import managers |
| Jam | `JamScreen`, sheets | Realtime jam service, player |
| Player | `PlayerHost` overlays | Playback, queue, lyrics, like, download, playlist, sheets |
| Recognition | `RecognitionSheet` | Audio recognition service |

---

## 6. Transitions per navigation edge

| Edge | Transition |
|------|-----------|
| Splash → Login / MainShell | No animation (popUpTo splash inclusive) |
| Login ↔ YouTubeLogin | Standard push / pop |
| MainShell tabs | Horizontal pager swipe (interactive) |
| MainShell → any pushed screen | Forward slide (restored-motion set uses fade+scale+slide; see `02` §2.2) |
| Pushed screen → back | Reverse slide / predictive back transform |
| Track tap → mini/full player | Mini player appears (no entrance animation needed except card height?); full player morph from mini card |
| Mini → Full | Container morph (`02` §5) |
| Full → Mini / close | Reverse morph |
| Lyrics tab ↔ Now Playing ↔ Queue | Horizontal/vertical slide with AnimatedContent; swipe gestures |
| Track context menu / sheets | Bottom sheet slide-up + scrim fade |
| Track → Artist/Album | Forward push; drill-down pushes new entry |
| Wrapped open/close | Standard push; internal slide story |
| Logout | Navigate Login, clear shell |

---

## 7. Deep links & intents

- App scheme in Android is `com.rheoson.app` deep link handled by routing;
  Jam supports `?code=` route parameter. Wrapped opened from account sheet /
  tile.
- RN: `app.json` scheme is `"rheoson"` (set in Phase 0).
  Define Expo Router routes so links open `/search?q=`, `/artist/...`,
  `/album/...`, `/playlist/...`, `/jam?code=...` directly. `typedRoutes`
  gives compile-time path checks.
- Share links from the app (Wrapped share card, lyric share) should deep
  link back when tapped (P2).

---

## 8. Screen-level states & accessibility

Every screen implements:

- **Loading:** skeleton (Feed, Discover, Playlist, Search, Artist, Album,
  Stats, Settings not needed) or inline spinner for small areas.
- **Empty:** icon + title + description + optional action (e.g. "No
  playlists yet — create one").
- **Error:** inline retry; keep previous content if any.
- **Offline:** show cached content; disable/queue mutations; offline chip.
- **Accessibility:** screen title announced; every icon-only button has a
  label; list rows are buttons with role and actions (activate,
  long-press); tabs expose selected state; progress bars expose value;
  lyrics lines are buttons (seek) with current line highlighted and
  `accessibilityLiveRegion="polite"` only if it doesn't spam the reader
  (announce on user request instead).
