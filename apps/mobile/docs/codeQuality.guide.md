# 07 — Code Quality Guide

Engineering standards for the React Native port. The bar: a codebase that a
new contributor can read in a day and that stays fast as it grows.

---

## 1. Project structure

Feature-first, with a shared design system. Keep route files thin.

```
apps/mobile/
├── app.json                 # Expo config (name Rheoson, scheme rheoson, plugins)
├── docs/                    # design docs, suffix-style names (design.system.md, ...)
├── assets/
│   ├── fonts/               # Figtree variable (+ lazy decorative fonts)
│   ├── images/              # app icon, adaptive icon, splash, wrapped art
│   └── icons/               # SVG icons if not using SF Symbols/vectors
└── src/
    ├── app/                 # Expo Router routes ONLY (thin route files)
    │   ├── _layout.tsx      # providers, fonts, splash, theme, query client
    │   ├── index.tsx        # shell / splash gate
    │   ├── login.tsx
    │   ├── (tabs)/
    │   │   ├── _layout.tsx  # custom tab bar + player overlay
    │   │   ├── feed.tsx
    │   │   ├── stats.tsx
    │   │   └── library.tsx
    │   ├── search.tsx
    │   ├── playlist/[id].tsx
    │   ├── feed/playlist/[id].tsx   # nested folder, no kebab-case
    │   ├── artist/[name].tsx
    │   ├── album/[title].tsx
    │   ├── discover.tsx
    │   ├── genres.tsx
    │   ├── moods/...
    │   ├── podcasts/...
    │   ├── releases.tsx
    │   ├── listeningStats.tsx
    │   ├── wrapped/...
    │   ├── settings/...
    │   └── ...
    ├── features/            # domain UI + logic (screens composed here)
    │   ├── feed/            # Feed tab placeholder + Appearance entry (Phase 2)
    │   │   └── __tests__/   # colocated tests (feedScreen.test.tsx)
    │   ├── player/          # PlayerLayer, MiniPlayer, FullPlayer, tabs, sheets
    │   ├── lyrics/
    │   ├── queue/
    │   ├── feed/
    │   ├── library/
    │   ├── playlists/
    │   ├── search/
    │   ├── stats/
    │   ├── wrapped/
    │   ├── settings/
    │   ├── downloads/
    │   ├── imports/
    │   ├── discovery/
    │   └── ...
    ├── components/          # shared design-system components
    │   ├── ui/              # Button, IconButton, Group, Segmented, Sheet, ...
    │   ├── media/           # Artwork, PlaylistCover, Waveforms
    │   └── layout/          # Header, Screen, CollapsingHeader, ...
    ├── theme/               # tokens, schemes, typography, motion, glass
    ├── stores/              # Zustand domain stores
    ├── api/                 # HTTP client, endpoints, types, query keys
    ├── db/                  # SQLite schema, migrations, queries
    ├── audio/               # AudioAdapter interface + expo-audio implementation
    ├── lib/                 # pure helpers (formatTime, encode, fuzzy, etc.)
    ├── hooks/               # shared hooks
    ├── i18n/                # translations + locale helpers
    └── types/               # shared TS types
```

Rules:

- `src/app` files only wire route params → feature screen; no business logic.
- Feature code may import from `components/`, `theme/`, `lib/`, `stores/`,
  `api/`, `db/`. Features should not reach into each other's internals;
  move shared pieces to `components/` or `lib/`.
- Every screen lives in a feature folder with its components, hooks, and
  tests colocated. Tests live in a `__tests__/` folder inside the feature or
  module folder, e.g. `src/features/feed/__tests__/feedScreen.test.tsx`.
- One primary export per file. Components use PascalCase file names
  (`MiniPlayer.tsx`). Hooks use camelCase starting with `use` (`usePlayer.ts`).
  Other files use a named suffix (`colors.tokens.ts`, `api.client.ts`,
  `shellScreen.test.tsx`). No kebab-case in file or folder names; use nested
  folders such as `features/player/controls/`.
- Expo Router files in `src/app/` use framework route names (`_layout.tsx`,
  `index.tsx`, `[id].tsx`). Feature screens use PascalCase under
  `src/features/<domain>/`.
- Keep files under ~300 lines where practical; split large screens into
  subcomponents in the same feature folder.
- Path alias `@/*` → `src/*` (already configured).

---

## 2. TypeScript standards

- `strict: true` (already on). No `any`. Use `unknown` + narrowing/zod at
  boundaries (API responses, storage parse).
- No non-null assertions unless proven; prefer guards.
- Types live next to their use or in `types/` if shared. Domain models:
  `Track`, `Artist`, `Album`, `Playlist`, `QueueItem`, `LyricLine`,
  `LyricWord`, `DownloadJob`, `Settings`, `Theme`, `UserProfile`.
- Branded ID types where useful (`TrackId`, `PlaylistId`).
- API types generated from the backend OpenAPI (like `apps/web` does with
  `npm run generate:types`) — do not hand-write what can be generated.
  Alternatively define a zod schema and infer types.
- Discriminated unions for state (`status: 'idle' | 'loading' | ...`).
- No default exports for utilities/components? Prefer named exports for
  refactor safety, except route files which Expo Router needs (default).
- Enforce with ESLint (Expo lint) + `tsc --noEmit` in CI. Add
  `@typescript-eslint/no-explicit-any` as error.

---

## 3. State management

| State kind | Tool | Examples |
|------------|------|----------|
| Server/remote data | TanStack Query | feed, search results, artist/album/playlist details, lyrics, metadata |
| UI/app state | Zustand | playback flags, current tab, expanded player, queue, theme prefs, sheets |
| Persisted simple prefs | MMKV | settings, session ids, UI flags |
| Relational library | SQLite | liked, playlists, history, stats, downloads, lyrics cache |
| Audio clock | audio module + shared values | position, duration, buffering |

Rules:

- Stores are small and domain-specific. One store per file, named
  `usePlayerStore` etc. Actions live in the store.
- Select narrowly: `const isPlaying = usePlayerStore(s => s.isPlaying)`.
  For object/array selections use `useShallow`.
- Never store derived values (e.g. `progress` as state) — derive or keep in
  a shared value.
- Query keys are centralized in `src/api/queryKeys.api.ts` (like Android's
  agent-level rule for web: never inline keys). Invalidations are helpers
  (`invalidateLibrary`, `invalidatePlaylists`) so every surface refreshes.
- Mutations use TanStack Query `useMutation` with optimistic updates where
  needed (like, add to playlist, reorder) and rollback.
- Persist only safe, small state. Hydrate at startup before splash hides
  (settings/theme/queue) or lazily (library).
- No provider hell: one root providers file (`QueryClientProvider`,
  `ThemeProvider`, `SafeAreaProvider`, `GestureHandlerRootView`,
  `BottomSheetModalProvider` if used).
- Side effects at the edges: screens trigger async, stores stay pure.

---

## 4. Data and API layer

- `src/api/api.client.ts`: one fetch/axios wrapper with base URL from env config
  (`EXPO_PUBLIC_API_URL`), auth headers when present, timeout, JSON parse,
  error normalization (`ApiError` with status + message), retry policy.
- `src/api/endpoints/*.ts`: typed functions per domain
  (`searchTracks`, `getHome`, `getStreamUrl`, `getLyrics`, ...).
- `src/api/queryKeys.api.ts`: hierarchical keys, e.g.
  `['search', query, filters]`, `['artist', name, browseId]`,
  `['playlist', id]`, `['lyrics', videoId, provider]`.
- Validate critical responses with zod (or runtime checks) at the boundary.
- Stream URLs: resolve through API; never embed keys/secrets. Track signed
  URL expiry and refresh when expired.
- SQLite: migrations in `src/db/db.migrations.ts`, schema version pragma,
  typed query helpers per table, transactions for multi-step writes.
  Async only. Never block the JS thread with big reads; paginate lists.
- Offline: queries read cache; mutations queue when offline if needed
  (likes/playlist edits — retry on reconnect).
- Secrets (Last.fm key, tokens) in `expo-secure-store`; no secrets in
  AsyncStorage or source.

---

## 5. Audio abstraction

Define an interface so the player UI never depends on a specific audio
library (verify SDK 58 `expo-audio` capabilities first):

```ts
interface AudioAdapter {
  load(track: PlayableTrack, startPositionMs?: number): Promise<void>;
  play(): void; pause(): void; seekTo(ms: number): Promise<void>;
  setRate(rate: number): void; setVolume(v: number): void;
  stop(): void;
  subscribe(listener: (state: PlaybackState) => void): () => void;
  // track ended → store advances queue
}
```

- All UI talks to a `usePlayer()` facade backed by the store + adapter.
- Queue advancement, repeat/shuffle, autoplay, scrobble thresholds, sleep
  timer, play history, and "pause on zero volume" live in the player
  controller (pure functions tested without audio).
- Lock-screen controls and background mode configured once at app start
  (verify Expo 58 config plugin settings).
- Handle interruptions (calls, other audio apps), route changes, Bluetooth
  and headset events; restore state after interruptions.

---

## 6. Component standards

- Components are pure and typed. `props` interfaces explicit; no `any`.
- Styling: `StyleSheet.create` + theme tokens (`useTheme()`); no raw hex,
  no magic durations. Inline style only for dynamic values.
- Animation: Reanimated in components; shared motion tokens from
  `theme/motion.tokens.ts`.
- Composition over configuration: small building blocks (`Group`,
  `GroupRow`, `IconButton`, `Chip`) instead of one 500-line `Card` with 20
  boolean props.
- Slots/children for flexible layouts (`children`, `leading`, `trailing`).
- Every interactive element: 44 dp min target, accessibility role/label,
  `testID` in stable pattern (`player.playPause`, `mini.expand`), press
  feedback, disabled state.
- List rows are `React.memo` and accept `onPress(item)` callbacks stable
  via store actions (pass id up rather than new closures per item).
- Do not handle gestures with `Touchable` where `Gesture.Pan` is needed.
- Modals/sheets from one primitive; no one-off `Modal` implementations.
- Error boundaries at route group level; fallback UI with retry.

---

## 7. Theming and platform adaptation

- No raw colors/spacing/radii outside `src/theme` (ESLint rule/check).
- `useTheme()` returns semantic tokens. Dark/light must both be tested.
- Platform differences belong in small helpers/components:
  - `src/lib/platform.detect.ts`: `isIOS`, `isAndroid`, `supportsGlass`, `haptics`.
  - `Icon`: SF Symbols on iOS, vector glyphs on Android.
  - Navigation: Expo Router native stack; iOS swipe back; Android
    predictive back.
  - Dynamic color: Android Material You via native module if available;
    iOS uses artwork/wallpaper-derived palette.
  - Fonts: variable font; fallback weights if platform limitation.
- Do not fork entire screens per platform. Use tokens + small conditionals.
- Safe areas, keyboard avoiding, status bar style, RTL via `I18nManager`.
- The design must feel native on iOS first (Apple-like typography,
  springs, materials, symbols), while Android gets Material-native touches
  (ripple, dynamic color, predictive back, 48 dp).

---

## 8. Accessibility

- Roles: `button`, `tab`, `header`, `switch`, `adjustable`, `summary`.
- Labels: every icon button has `accessibilityLabel`; state via
  `accessibilityState` (selected, checked, disabled, busy); values via
  `accessibilityValue` (sliders, progress).
- Hints for non-obvious gestures (swipe to dismiss/queue, long press).
- Touch targets ≥ 44 dp (48 dp Android preference); visual elements can be
  smaller.
- Contrast checked in theme tests; no color-only meaning.
- Dynamic type: `maxFontSizeMultiplier={1.3}`, test 200% then clamped.
- Reduced motion + haptics setting respected everywhere.
- Focus order and modal focus trapping (native modals handle it; custom
  sheets must).
- Screen reader tests on iOS (VoiceOver) and Android (TalkBack) for the
  player, library, settings, search.

---

## 9. Internationalization

- All user-visible strings in `src/i18n/locales/en.locale.json` via a `t('key')`
  function. No literals in components (except debug/dev).
- Keys mirror Android string names where meaningful
  (`player_time_elapsed`, `login_guest`, etc.) to ease porting 1,425
  strings and 37 locales.
- Plurals with Intl/ICU or i18n plural rules.
- Numbers/dates via cached `Intl.NumberFormat`/`DateTimeFormat` with the
  active locale.
- Language setting (Android `AppLanguage`) stored in settings; apply with
  `expo-localization` + i18n; RTL support (`ar`, `iw`, `fa`, `ur`) via
  `I18nManager` and logical margins.
- Start with English, then add locales by porting `values-<code>/strings.xml`.
- Wrapped/editorial text may remain English-first but should be keyed.

---

## 10. Logging, errors, diagnostics

- `src/lib/log.service.ts`: dev console logger; production ring buffer (last 500
  lines) + optional Sentry (`@sentry/react-native` — verify Expo SDK 58
  install) with crash reporting off unless DSN configured (matches
  Android).
- Never log tokens, cookies, API keys, or full stream URLs.
- Normalize errors (`ApiError`, `AudioError`, `StorageError`); user-facing
  messages are friendly and short.
- Global JS error handler + unhandled promise rejection handler.
- Error boundaries with "Try again" and diagnostics copy button.
- Analytics: none by default; add only with consent.

---

## 11. Testing

- **Typecheck:** `npx tsc --noEmit` — zero errors.
- **Lint:** `npx expo lint` (set up ESLint if missing) — zero errors.
- **Unit tests:** Jest + React Native Testing Library (install and configure
  with SDK 58 — verify docs). Test pure logic first:
  - `formatTime` / `seekTimeLabels` (mirror Android's `SeekBarTimeLabelTest`:
    clamp, hours, unknown duration, toggle label)
  - queue math: shuffle order, repeat modes, next/prev, remove/undo, reorder
  - motion math: spring settle budgets, no overshoot (mirror
    `MotionVerificationTest`)
  - settings schema validation, migrations, backup/restore round trip
  - lyric timing: active line index, karaoke progress, line transition focus
  - theme: contrast ratios, AMOLED tokens, scheme generation (mirror
    `UiVerificationTest`)
- **Component tests:** render key primitives (SeekTimePill toggle, GroupRow,
  SegmentedChip, MiniPlayer icon), snapshot-free assertions with queries.
- **E2E / smoke (optional):** Maestro flows: launch → feed → search → play →
  open player → lyrics → queue → settings toggle. Verify Maestro supports
  Expo SDK 58 builds before adopting.
- **Device checks:** both platforms per phase; record results in PR.
- **CI:** `.github/workflows/mobile.yml` running install → `tsc` → lint →
  tests → `expo export` (bundle check). Use Node version from the SDK 58
  docs.
- Do not weaken assertions or skip tests to pass. Fix the cause.

---

## 12. Git and review workflow

- Conventional commits, imperative, no footers, no AI mention:
  `feat(player): add mini player morph`, `fix(lyrics): clamp offset`.
- Small focused commits; one feature per PR; reference docs sections.
- Before commit: `npx tsc --noEmit`, `npx expo lint`, `npm test`.
- Never commit secrets, `.env`, `node_modules`, `.expo` state, or generated
  native folders (`ios/`, `android/` are continuous native generation).
- Do not edit generated files by hand.
- Branch naming: `mobile/<phase>/<feature>` or similar.
- PR description: what changed, docs section followed, screenshots/video of
  animation on both platforms, device used, tests run, known gaps.
- Update these docs when a design decision changes (docs are part of the
  codebase).

---

## 13. Code review checklist

- [ ] Follows `design.system.md` tokens (no raw colors/durations).
- [ ] Matches `motion.transitions.md` motion values/gates.
- [ ] Uses documented component primitives (`03`).
- [ ] Route and navigation match `04` (kept tabs, safe back, params).
- [ ] Feature priority/scope matches `05` (no dead settings/controls).
- [ ] Passes `06` performance checklist (worklets, lists, images, loops).
- [ ] TypeScript strict, no `any`, zod at boundaries.
- [ ] Handles loading / empty / error / offline.
- [ ] Accessibility: labels, roles, targets, contrast, reduced motion.
- [ ] i18n: all strings keyed.
- [ ] iOS + Android behavior verified or explicitly noted as unverified.
- [ ] Tests for pure logic added/updated.
- [ ] Cleanup: subscriptions, timers, prefetches, listeners.

---

## 14. Anti-patterns to reject

- `setState` in scroll/gesture handlers; JS-driven animations.
- Raw hex colors or magic numbers in screens.
- One giant store or one giant theme context.
- Inline `style={{}}` objects recreated per render (except tiny dynamic).
- Inline anonymous row renderers in lists; index keys.
- Full-screen real-time blur on Android.
- Infinite animations that ignore visibility/reduce motion.
- Duplicating platform UI instead of adapting tokens/components.
- Adding a feature flag instead of fixing the behavior (Android rule).
- Silent `try/catch` swallowing errors; logging secrets.
- Copying Android native-heavy settings into RN without the feature.
- Hand-editing native `ios/`/`android/` folders or `app.json`-generated
  files.
- Screens that assume online or instant data.
