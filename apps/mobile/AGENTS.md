This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Project naming rules

- Components use PascalCase: `ShellScreen.tsx`, `MiniPlayer.tsx`.
- Hooks use camelCase starting with `use`: `useAppTheme.ts`, `usePlayer.ts`.
- All other files use a named suffix: `colors.tokens.ts`, `api.client.ts`, `theme.store.ts`, `shellScreen.test.tsx`.
- Tests live in `__tests__/` folders next to the code they cover and keep the `.test.ts` or `.test.tsx` suffix, e.g. `src/features/shell/__tests__/shellScreen.test.tsx`.
- No kebab-case in file or folder names. Use nested folders such as `features/player/controls/` instead of hyphenated names.
- Expo Router special files stay in `src/app/` with framework names (`_layout.tsx`, `index.tsx`, `[id].tsx`). Feature screens use PascalCase and live under `src/features/<domain>/`.
- Tool-required config names stay unchanged (`app.json`, `tsconfig.json`, `package.json`, `eslint.config.js`, `jest.config.js`).

## Save-point workflow

- Commit and tag each work item as its own save point. Do not batch work into one commit.
- Tags use `v3.6.PHASE.N`. `N` starts at 1 for the first work commit in a phase and goes up by 1 for each next work commit. There is no cap: a phase can need 4, 12, or more work commits (for example `v3.6.0.1` docs through `v3.6.0.4` checks, and Phase 7 can reach `v3.6.7.12` or higher).
- Use conventional, imperative commit messages. No footers and no AI mention.
- Push the commit and annotated tag with `git push origin rheoson-v3 --follow-tags`.

## Project docs

Read `docs/execution.plan.md` for phases and breakpoints. Design and behavior
docs live in `docs/` with suffix-style names (`design.system.md`,
`motion.transitions.md`, `components.guide.md`, `screens.navigation.md`,
`features.map.md`, `performance.guide.md`, `codeQuality.guide.md`,
`improvements.plan.md`, `gaps.review.md`).

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npm test                    # Jest
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint, typecheck and tests before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
