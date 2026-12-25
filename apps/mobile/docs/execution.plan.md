# Execution Plan and Save Points

This is the agreed delivery plan for the React Native port. Each work item gets
its own commit and annotated tag. Stop at each breakpoint for review.

Tag format: `v3.6.PHASE.N`. `N` starts at 1 for the first work commit in a phase
and goes up by 1 for each next work commit. There is no upper limit. A phase
uses as many numbered commits as it needs: Phase 0 starts at `v3.6.0.1`, while
Phase 7 may go past `v3.6.7.12`.

Push each save point with:

```bash
git push origin rheoson-v3 --follow-tags
```

Phases 4 to 10 are the original UI phases, moved before engine wiring. Each row
keeps its original scope. Player UI and Lyrics UI use a stub adapter until
Phase 11 adds the real audio engine. Phase 12 stays after Phase 11 because
downloads and offline playback need the engine.

| Phase | Save-point tags | Work | Exit check / breakpoint |
|-------|-----------------|------|-------------------------|
| 0 — Clean scaffold | starts at `v3.6.0.1` | Remove Expo demo files. Set Rheoson name, scheme, bundle IDs, icons, splash, predictive back. Add lint, typecheck, Jest and CI. Rename docs to the file rules. Create the folder tree. | App starts to a themed empty shell. **Breakpoint:** review folder tree and app config. |
| 1 — Design system | starts at `v3.6.1.1` | Tokens from `design.system.md`: colors, themes, type scale, spacing, radius, motion. Figtree font. AppText, icons, pressable, glass fallback, sheets, chips, segmented control, skeleton, empty/error state, toast, search field. | Design system renders in light and dark. **Breakpoint:** approve look and tokens. |
| 2 — App shell | starts at `v3.6.2.1` | Root layout, tabs (Feed, Home/Stats, Library, Search), custom tab bar, splash gate, offline banner, player overlay slot, theme/settings stores, persisted settings. | Tabs keep state on back; both themes work; saved settings survive restart. |
| 3 — Data layer (Android 1:1) | starts at `v3.6.3.1` | Port the Android standalone data layer to TypeScript: models, InnerTube/YouTube Music client and parsers, repositories, local SQLite stores (likes, history, playlists, cache), secure storage, test fixtures. Guest use first; no `apps/api` dependency. | **Data source approved:** use the Android standalone layer. Exit: lint, typecheck, tests with coverage, export; tests use recorded fixtures. |
| 4 — Feed and search | starts at `v3.6.4.1` | Feed shelves, pull-to-refresh, skeletons, cached first paint. Search suggestions, recent items, filters, results, top result. Track menu, add to playlist, Liked Songs. | Feed and search are usable end to end. |
| 5 — Player UI | starts at `v3.6.5.1` | Floating glass dock, mini player with swipe/expand and play/pause morph, full player with blurred artwork, gesture artwork, scrub seek bar, transport, utility rail, track options sheet, queue tab with save/clear/lock, swipe actions, drag reorder, row menu, and Undo, sleep timer. | Player open, seek and queue work on device. |
| 6 — Lyrics | starts at `v3.6.6.1` | Synced and plain lyrics, karaoke renderer, tap-to-seek, offset/size, translation and romanization where available. | **Breakpoint:** review lyrics smoothness and look. |
| 7 — Library and playlists | starts at `v3.6.7.1` | Library tab, filters, grid/list, playlist detail, create/edit/reorder, pinned items, play and shuffle. | Playlists and likes survive restart. |
| 8 — Stats and history | starts at `v3.6.8.1` | Home/Stats tab, count-up stats, podium, history list, listening charts. | Charts and history match stored data. |
| 9 — Discovery and showcases | starts at `v3.6.9.1` | Genres, moods, new releases, podcasts, artist and album pages, Wrapped, lyric share cards, extra player backgrounds and designs. | Visual review against the Android app. |
| 10 — Finish settings | starts at `v3.6.10.1` | Honest settings: hide features not ported. Accessibility, localization, tablets, landscape, reduced motion. | Audit checklist from the docs passes. |
| 11 — Audio engine spike | starts at `v3.6.11.1` | Test Expo SDK 58 audio module on Android and iOS: background playback, lock-screen controls, seek, queue, state restore. Define one audio adapter and `player.store.ts`. | **Breakpoint:** go/no-go on audio module with a real device build. |
| 12 — Downloads and offline | starts at `v3.6.12.1` | Resumable downloads, download manager UI, offline playback, storage screen, local file import, backup and restore JSON. | **Breakpoint:** check offline and download limits on Android and iOS. |
| 13 — Hardening and preview | starts at `v3.6.13.1` | Performance pass, FlashList/TanStack checks, tests, EAS build profiles, Android and iOS preview builds. | **Breakpoint:** release candidate review and signing decision. |
| 14+ — Later | starts at `v3.6.14.1` | Jam, YouTube/Spotify/Last.fm connections, widgets, Live Activities, Auto/CarPlay, Wear, Cast, recognition. | Only after core is stable. |

## Progress

- Phase 3 data layer is complete: `v3.6.3.1` models and SQLite stores,
  `v3.6.3.2` InnerTube client and stream resolver contract, `v3.6.3.3` query
  layer, feed cache, services, and hooks, `v3.6.3.4` EAS profiles and exit
  checks. Source folders were organized in `v3.6.3.5` and module comments were
  added in `v3.6.3.6`.
- The plan was reordered so UI phases 4 to 10 run before the audio engine.
  Phase scopes are unchanged.
- Phase 4 (Feed and search) is complete through `v3.6.4.4`: shared media
  cards, Feed shelves, chips and continuation pages, Search suggestions,
  recent searches, tabs and top result, track menu, add to playlist, and Liked
  Songs.
- Phase 5 (Player UI) is expanded and complete in code through `v3.6.5.6`:
  `v3.6.5.3` floating glass dock and mini player with swipe math, artwork
  scale, and play/pause morph; `v3.6.5.4` full player expansion with blurred
  artwork background, gesture artwork, scrub seek bar with remaining-time
  toggle, transport controls, and utility rail; `v3.6.5.5` track options sheet
  with artwork header, album chip, quick actions, share, copy, sleep timer, and
  remove-from-queue; `v3.6.5.6` embedded queue tab with save-as-playlist,
  clear-upcoming, lock, swipe left remove with Undo, swipe right playlist
  picker, drag handle reorder, and row menu. Device playback waits for Phase 11;
  device gesture feel still needs a real build. Next is Phase 6 (Lyrics). The
  real audio engine lands in Phase 11 after the UI phases.

## Out of scope for the first pass

C++ audio engine, DSP/EQ, USB bit-perfect output, DSD, Android Auto, Wear OS,
Google Cast, home-screen widgets, Discord RPC, Canvas/synced-video downloads.
Do not show dead settings for unported features.
