# Execution Plan and Save Points

This is the agreed delivery plan for the React Native port. Each work item gets
its own commit and annotated tag. Stop at each breakpoint for review.

Tag format: `v3.6.PHASE.N`. `N` starts at 1 for the first work commit in a phase
and goes up by 1 for each next work commit in that phase. Example Phase 0:
`v3.6.0.1` docs, `v3.6.0.2` scaffold, `v3.6.0.3` config, `v3.6.0.4` checks.

Push each save point with:

```bash
git push origin rheoson-v3 --follow-tags
```

| Phase | Save-point tags (example) | Work | Exit check / breakpoint |
|-------|---------------------------|------|-------------------------|
| 0 — Clean scaffold | `v3.6.0.1`–`v3.6.0.4` | Remove Expo demo files. Set Rheoson name, scheme, bundle IDs, icons, splash, predictive back. Add lint, typecheck, Jest and CI. Rename docs to the file rules. Create the folder tree. | App starts to a themed empty shell. **Breakpoint:** review folder tree and app config. |
| 1 — Design system | `v3.6.1.1`–`v3.6.1.4` | Tokens from `design.system.md`: colors, themes, type scale, spacing, radius, motion. Figtree font. AppText, icons, pressable, glass fallback, sheets, chips, segmented control, skeleton, empty/error state, toast, search field. UI gallery route. | Gallery renders in light and dark. **Breakpoint:** approve look and tokens. |
| 2 — App shell | `v3.6.2.1`–`v3.6.2.4` | Root layout, tabs (Feed, Home/Stats, Library, Search), custom tab bar, splash gate, offline banner, player overlay slot, theme/settings stores, persisted settings. | Tabs keep state on back; both themes work. |
| 3 — Data layer | `v3.6.3.1`–`v3.6.3.4` | Typed API client from `apps/api` OpenAPI types, TanStack Query, secure storage, local SQLite/MMKV stores, test fixtures. | **Breakpoint before work:** approve data source. Default: reuse `apps/api` behind an adapter. |
| 4 — Audio engine spike | `v3.6.4.1`–`v3.6.4.4` | Test Expo SDK 58 audio module on Android and iOS: background playback, lock-screen controls, seek, queue, state restore. Define one audio adapter and `player.store.ts`. | **Breakpoint:** go/no-go on audio module with a real device build. |
| 5 — Player UI | `v3.6.5.1`–`v3.6.5.4` | Mini player, full player, Now Playing v1, open/close animation, seek bar, transport, like v1, queue with reorder and swipe remove, sleep timer. | Player open, seek and queue work on device. |
| 6 — Lyrics | `v3.6.6.1`–`v3.6.6.4` | Synced and plain lyrics, karaoke renderer, tap-to-seek, offset/size, translation and romanization where available. | **Breakpoint:** review lyrics smoothness and look. |
| 7 — Feed and search | `v3.6.7.1`–`v3.6.7.4` | Feed shelves, pull-to-refresh, skeletons, cached first paint. Search suggestions, recent items, filters, results, top result. Track menu, add to playlist, Liked Songs. | Feed and search are usable end to end. |
| 8 — Library and playlists | `v3.6.8.1`–`v3.6.8.4` | Library tab, filters, grid/list, playlist detail, create/edit/reorder, pinned items, play and shuffle. | Playlists and likes survive restart. |
| 9 — Stats and history | `v3.6.9.1`–`v3.6.9.3` | Home/Stats tab, count-up stats, podium, history list, listening charts. | Charts and history match stored data. |
| 10 — Downloads and offline | `v3.6.10.1`–`v3.6.10.4` | Resumable downloads, download manager UI, offline playback, storage screen, local file import, backup and restore JSON. | **Breakpoint:** check offline and download limits on Android and iOS. |
| 11 — Discovery and showcases | `v3.6.11.1`–`v3.6.11.4` | Genres, moods, new releases, podcasts, artist and album pages, Wrapped, lyric share cards, extra player backgrounds and designs. | Visual review against the Android app. |
| 12 — Finish settings | `v3.6.12.1`–`v3.6.12.4` | Honest settings: hide features not ported. Accessibility, localization, tablets, landscape, reduced motion. | Audit checklist from the docs passes. |
| 13 — Hardening and preview | `v3.6.13.1`–`v3.6.13.4` | Performance pass, FlashList/TanStack checks, tests, EAS build profiles, Android and iOS preview builds. | **Breakpoint:** release candidate review and signing decision. |
| 14+ — Later | `v3.6.14.1`+ | Jam, YouTube/Spotify/Last.fm connections, widgets, Live Activities, Auto/CarPlay, Wear, Cast, recognition. | Only after core is stable. |

## Out of scope for the first pass

C++ audio engine, DSP/EQ, USB bit-perfect output, DSD, Android Auto, Wear OS,
Google Cast, home-screen widgets, Discord RPC, Canvas/synced-video downloads.
Do not show dead settings for unported features.
