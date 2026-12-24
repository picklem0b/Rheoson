# Rheoson Mobile

React Native (Expo SDK 58) port of the Rheoson music app for iOS and Android.

**Status: Phase 1 design system.** The app starts to a themed shell and an
interactive UI gallery at `/gallery` (themes, typography, color tokens,
controls, and feedback states). Waiting for look and token approval before
Phase 2.

## Stack

- Expo SDK 58, React Native 0.88, React 19, TypeScript (strict)
- Expo Router with typed routes and React Compiler
- Reanimated 4, Gesture Handler, Safe Area Context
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
npm run export       # bundle check
```

## Design system

- Themes: Signature Light, Signature Dark, Blue City, Dark Amber.
- First launch picks light or dark from the OS scheme. A manual pick overrides
  it until the app restarts.
- Token modules live in `src/theme/`; primitives live in `src/components/ui/`.
- Open the gallery from the shell, or route to `/gallery`.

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
├── assets/
│   ├── fonts/               # Figtree variable font and OFL license
│   ├── icons/               # custom SVG icons (when needed)
│   └── images/              # app icon, adaptive icon, splash
├── docs/                    # design and behavior docs
├── src/
│   ├── app/                 # Expo Router routes only (_layout, index, ...)
│   ├── features/            # domain UI and logic, one folder per domain
│   │   ├── shell/           # themed shell with gallery entry
│   │   │   └── __tests__/   # colocated tests
│   │   └── gallery/         # UI gallery screen (Phase 1)
│   │       └── __tests__/   # colocated tests
│   ├── components/
│   │   ├── layout/          # shared header, screen, header stack
│   │   ├── media/           # artwork, covers, waveforms
│   │   └── ui/              # shared design-system primitives
│   ├── theme/               # color, type, motion, spacing tokens
│   ├── stores/              # Zustand stores
│   ├── api/                 # HTTP client, endpoints, query keys
│   ├── db/                  # SQLite schema and migrations
│   ├── audio/               # AudioAdapter and playback engine
│   ├── lib/                 # pure helpers
│   ├── hooks/               # shared hooks
│   ├── i18n/                # translations and locale helpers
│   └── types/               # shared TypeScript types
```

CI lives at the repository root in `.github/workflows/mobile.yml`.

Planned feature folders under `src/features/`: `player`, `lyrics`, `queue`,
`feed`, `library`, `playlists`, `search`, `stats`, `wrapped`, `settings`,
`downloads`, `imports`, `discovery`. Each domain gets its own nested folders
when implemented.

## Naming rules

- Components: PascalCase, e.g. `ShellScreen.tsx`.
- Hooks: camelCase starting with `use`, e.g. `useAppTheme.ts`.
- All other files: subject plus named suffix, e.g. `colors.tokens.ts`,
  `api.client.ts`, `shellScreen.test.tsx`.
- Tests live in `__tests__/` folders next to their subject, e.g.
  `src/features/shell/__tests__/shellScreen.test.tsx`.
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
