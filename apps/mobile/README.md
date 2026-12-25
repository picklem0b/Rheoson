# Rheoson Mobile

React Native (Expo SDK 58) port of the Rheoson music app for iOS and Android.

**Status: Phase 5 (Player UI) complete in code through `v3.6.5.6`; Phase 6
(Lyrics) is next.** The app opens on a gated four-tab shell (Feed, Stats,
Library, Search) with a floating glass dock, offline banner, and a root player
overlay slot. The Appearance sheet in the Feed header switches themes, AMOLED,
and haptic feedback; settings persist across restarts. The guest data layer
covers the InnerTube client and parsers, local SQLite repositories, secure
storage, TanStack Query hooks, and a cached home feed. Feed shelves, chips, and
Search suggestions, recent searches, top result, and tabbed results use real
InnerTube data with loading, error, empty, and refresh states. Track options,
Add to playlist, and Liked Songs use local SQLite stores. The player UI
includes a floating dock mini player with swipe gestures and play/pause morph,
and an expanded full player with blurred artwork, gesture artwork, scrub seek
bar, transport controls, utility rail, sleep timer, and a queue tab with save,
clear, lock, swipe actions, drag reorder, and Undo. Everything runs against the
engine-free player store; real audio playback lands in Phase 11.

## Stack

- Expo SDK 58, React Native 0.88, React 19, TypeScript (strict)
- Expo Router with typed routes and React Compiler
- Reanimated 4, Gesture Handler, Safe Area Context
- Zustand stores; settings persisted with `expo-sqlite/kv-store`
- TanStack Query for remote data; SQLite repositories for local library state
- `expo-secure-store` for account secrets; `expo-dev-client` for development builds
- Network status from `expo-network`
- Figtree variable font (OFL) loaded with `expo-font`; design tokens in `src/theme/`
- ESLint (Expo config), Jest with `jest-expo`, React Native Testing Library
- CI workflow: `.github/workflows/mobile.yml`

## Commands

Run from `apps/mobile`:

```bash
npm install
npm run start        # Expo dev server
npm run android      # open on Android
npm run ios          # open on iOS
npm run lint         # Expo ESLint
npm run typecheck    # tsc --noEmit
npm test             # Jest
npm run test:ci      # Jest with coverage gate (CI)
npm run export       # bundle check
```

## EAS build profiles

`eas.json` defines three profiles:

- `development`: internal development client build for testing native modules.
- `preview`: internal build, Android APK, for device checks without stores.
- `production`: store build with automatic version increment.

Link the Expo project once with `npx eas-cli init` before running a cloud build.

## Data layer

- `src/api/` is split by role: `innertube/` holds the guest client, parsers,
  JSON helpers, constants, and recorded fixtures; `http/` holds the fetch
  transport; `query/` holds the TanStack Query client and query keys.
- `src/db/client/` holds the SQLite wrapper, schema, migrations, and SQL
  adapter. `src/db/repositories/` mirrors the Android Room v17 tables for
  likes, history, playlists, downloads, artwork, exclusions, related edges,
  and podcast progress. `src/db/cache/` stores the last good home feed page
  for offline first paint.
- `src/data/services/` wires the InnerTube client, SQLite repositories, feed
  cache, and stream resolver contract into one lazy services container.
  `src/data/provider/` exposes it to React through context.
- `src/hooks/feed/`, `src/hooks/search/`, and `src/hooks/library/` expose
  typed TanStack Query hooks such as `useHomeFeed`, `useSearchTracks`,
  `useLikedSongs`, and the optimistic `useSetTrackLiked`.
- Tests use recorded InnerTube fixtures and a real in-memory SQLite database
  through Node's built-in `node:sqlite`.
- Stream extraction stays behind the `StreamResolver` interface in
  `src/audio/resolver/`; the native resolver arrives in Phase 11, after the UI
  phases.

## Design system

- Themes: Signature Light, Signature Dark, Blue City, Dark Amber.
- On first launch the app follows the OS light or dark scheme. There is no
  visible System option in the Appearance sheet. A manual pick is saved and
  survives restarts.
- The AMOLED toggle appears only while a dark theme is active. Haptic feedback
  can be turned off in the same sheet.
- Token modules live in `src/theme/tokens/`; the provider and hook live in
  `src/theme/provider/`. Primitives live in `src/components/ui/`.

## App shell

- Root layout waits for fonts and settings hydration behind the splash screen.
- Tabs keep their state when you switch tabs or open and close pushed screens.
  They live in `src/app/(tabs)/`: Feed (`index`), Stats, Library, Search.
- A floating glass dock uses 48 dp targets, a selected pill label, roving
  selected tint, and tab history back behavior. Content scaffolds reserve dock
  and mini-player clearance.
- The offline banner floats below the status bar when the device is offline or
  the internet is unreachable, with reduced-motion support.
- `PlayerOverlaySlot` is an absolute-fill, touch-transparent host above the
  navigator for the mini player. The mini player sits on the dock, supports
  horizontal prev/next, downward stop-and-clear, and upward expand gestures.
  The full player opens as a modal route at `/player`; Liked Songs opens at
  `/liked`.
- The player store drives the mini player, full player, queue tab, track options
  sheet, and sleep timer. The queue stores a lock state, keeps the current track
  on clear, and supports insert/Undo. Saving a queue writes a custom playlist
  through the shared playlist hook. A stub progress clock fills in for audio
  until Phase 11.

## App config

- App name: `Rheoson`
- URL scheme: `rheoson`
- iOS bundle ID: `com.rheoson.mobile`
- Android package: `com.rheoson.mobile`

The package IDs differ from the native Android app (`com.rheoson.app`), so both
apps can be installed side by side.

- Appearance: automatic light and dark mode
- Brand accent: `#FF1477`; splash background: `#080809`
- Icons: brand pink icon and Android adaptive foreground/monochrome generated
  from the Android brand mark
- Predictive back: enabled on Android
- Orientation: follows the device

## Folder tree

```text
apps/mobile/
├── app.json                 # Expo config
├── eas.json                 # EAS build profiles
├── assets/
│   ├── fonts/               # Figtree variable font and OFL license
│   ├── icons/               # custom SVG icons (when needed)
│   └── images/              # app icon, adaptive icon, splash
├── docs/                    # design and behavior docs
└── src/
    ├── app/                 # Expo Router routes only
    │   ├── _layout.tsx      # splash gate, providers, overlays
    │   └── (tabs)/          # Feed, Stats, Library, Search routes
    ├── features/            # domain UI and logic, one folder per domain
    │   ├── feed/            # Feed shelves, chips, card layout, loading skeleton
    │   ├── stats/           # Stats tab placeholder
    │   ├── library/         # Library tab placeholder
    │   ├── search/          # Search, suggestions, recent searches, results
    │   ├── player/          # Mini/full player, seek bar, transport, track options
    │   ├── queue/           # Queue tab, save queue sheet, swipe/drag helpers
    │   ├── playlists/       # Liked Songs and add-to-playlist sheet
    │   └── settings/        # Appearance sheet
    ├── components/
    │   ├── layout/          # AppTabBar, TabScaffold, OfflineBanner, PlayerOverlaySlot
    │   ├── media/           # Artwork, ShelfCard, TrackRow (covers, waveforms later)
    │   └── ui/              # shared design-system primitives
    ├── api/
    │   ├── innertube/       # client, constants, JSON helpers, parsers, fixtures
    │   ├── http/            # fetch transport
    │   └── query/           # Query client and centralized query keys
    ├── audio/
    │   └── resolver/        # StreamResolver contract
    ├── data/
    │   ├── provider/        # DataServicesProvider context
    │   └── services/        # lazy data service container
    ├── db/
    │   ├── client/          # database wrapper, schema, migrations, SQL adapter
    │   ├── repositories/    # Android Room v17 equivalent repositories
    │   ├── cache/           # offline feed cache
    │   └── __tests__/       # shared SQLite and key-value test helpers
    ├── hooks/
    │   ├── feed/            # Feed queries
    │   ├── search/          # Search queries
    │   ├── library/         # Likes and playlist mutations
    │   ├── player/          # Stub progress clock and sleep timer
    │   └── ui/              # motion and layout hooks
    ├── lib/
    │   ├── crypto/          # hashing helpers
    │   ├── storage/         # secure storage wrapper
    │   └── track/           # track identity and text helpers
    ├── stores/
    │   ├── player/          # queue, playback state, sleep timer store
    │   └── settings/        # settings schema, storage, Zustand store
    ├── theme/
    │   ├── tokens/          # color, type, space, radius, motion, glass tokens
    │   └── provider/        # theme context, provider, useTheme
    ├── i18n/                # translations and locale helpers
    └── types/
        ├── music/           # track, stream, and feed types
        └── library/         # stored track and library types
```

Tests sit in `__tests__/` folders next to the files they cover.

CI lives at the repository root in `.github/workflows/mobile.yml`.

Planned feature folders under `src/features/`: `lyrics`, `wrapped`,
`downloads`, `imports`, `discovery`. Each domain gets its own nested folders
when implemented.

## Naming rules

- Components: PascalCase, e.g. `FeedScreen.tsx`.
- Hooks: camelCase starting with `use`, e.g. `useAppTheme.ts`.
- All other files: subject plus named suffix, e.g. `colors.tokens.ts`,
  `innertube.client.ts`, `feedScreen.test.tsx`.
- Tests live in `__tests__/` folders next to their subject, e.g.
  `src/features/feed/__tests__/feedScreen.test.tsx`.
- No kebab-case in file or folder names. Use nested folders instead, e.g.
  `features/player/controls/`.
- Expo Router special names (`_layout.tsx`, `index.tsx`, `[id].tsx`) stay as
  framework files. Feature screens live in PascalCase under `src/features/`.
- Tool config files keep their required names (`app.json`, `tsconfig.json`,
  `eslint.config.js`, `jest.config.js`).

## Save points

Each work item gets its own commit and annotated tag, both pushed together. Use
conventional imperative commit messages with no footer.

Tag format: `v3.6.PHASE.N`. `N` starts at 1 and goes up by 1 for each work
commit in the phase. There is no upper limit; keep counting for every work item
the phase needs. Example Phase 0: `v3.6.0.1` docs, `v3.6.0.2` scaffold,
`v3.6.0.3` config, `v3.6.0.4` checks. Phase 7 may go to `v3.6.7.12` or past it.

Push with:

```bash
git push origin rheoson-v3 --follow-tags
```

See [docs/execution.plan.md](docs/execution.plan.md) for all phases and
breakpoints.

## Docs

- [Design system](docs/design.system.md)
- [Motion and transitions](docs/motion.transitions.md)
- [Components](docs/components.guide.md)
- [Screens and navigation](docs/screens.navigation.md)
- [Feature map](docs/features.map.md)
- [Performance](docs/performance.guide.md)
- [Code quality](docs/codeQuality.guide.md)
- [Improvements and plan](docs/improvements.plan.md)
- [Gap review](docs/gaps.review.md)
- [Execution plan](docs/execution.plan.md)
