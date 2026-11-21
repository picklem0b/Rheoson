# Identity

Rheoson looks like a small printed radio paper: a masthead, a dateline, numbered sections and ink
rules, with one electric accent. The catalogue is free and open, so the interface is a public
notice rather than a shop window.

## Voice

- Plain, a little dry, never salesy. "The wire is down." "Read on · 8 more."
- Labels are set in mono capitals and read like an index: `EDITION 325`, `ON AIR`, `NOW SPINNING`.
- Numbers are folios, not badges: `01 — Recently listened`, `01` to `08` for the mood index.

## Type

| Role    | Face                                     | Where                                        |
| ------- | ---------------------------------------- | -------------------------------------------- |
| Display | Instrument Serif                         | mastheads, section titles, player title      |
| Reading | Instrument Sans (`--font-instrument`)    | rows, body copy, controls                    |
| Meta    | Geist Mono, `.eyebrow` (9px, 0.18em)     | datelines, artist credits, durations, counts |

`.eyebrow` lives in the components layer so a utility such as `text-primary-foreground` still wins.

## Stock

Four themes, each a paper and an ink, all on the same vermilion rule:

| Theme  | Label   | Stock          | Ink     |
| ------ | ------- | -------------- | ------- |
| frost  | Paper   | warm newsprint | ink     |
| midnight | Ink   | warm black     | bone    |
| ember  | Ember   | oxblood        | gold    |
| clay   | Archive | cool grey      | prussian|

Paper is the default. `--radius` is 0.35rem, so cards, rows and inputs sit close to square; the
nav dock uses 10px while it carries the player.

## Rules of the page

- Hairlines, not cards. Lists are separated by `border-b border-border/70`, and section titles by a
  rule that runs the full measure.
- Square corners on media and controls (`rounded-[2px]`). Only the transport button stays a circle.
- Printed depth: a 3–6px offset shadow in the border colour, never a soft glow.
- No glass except the floating player, where the opacity and finish preferences still apply.
- Motion is a spring press and a wipe between themes; nothing floats, nothing bounces on entry.
- The halftone screen behind Now Playing is the artwork printed at low ink, not a blurred backdrop.

## Screens

- **Home** — masthead with dateline, headline, deck and the record on air; then numbered sections.
  At `lg` the masthead becomes a sticky left column, so the page reads as a front page, not a feed.
- **Search** — the search field is a ruled line in display type; moods are an eight-entry index.
- **Library** — collections, saved tracks and recents as numbered sections; list view is ruled rows.
- **Chat** — messages are notes: mine in vermilion ink, theirs on a ruled card.
- **Now Playing** — a sleeve with an offset shadow, ruled action strip, artist panel.
- **Dock** — tabs, seek rule, transport in one printed block; the active tab is a vermilion rule.

## The six criteria

1. **Interface** — one type system, one accent, four stocks; every surface has a rule, a folio or a
   measure, so no screen looks assembled from a kit.
2. **Experience** — five tabs and no dead ends; the dock keeps playback one tap away, guest paths
   never block on sign-in, and every state (loading, empty, error, hidden track) is written in voice.
3. **Features** — open-catalogue search, queue and shuffle, blends with friends, lyrics, offline
   saves, sync, Media Session, themes and a settings surface with real consumers.
4. **Originality** — print idioms (folios, datelines, halftone, offset shadows) instead of the usual
   glass-and-glow streaming skin.
5. **Creativity** — the masthead is the home screen; the mood picker is an index; the dock is a
   single printed panel with the transport built in.
6. **Availability** — guest mode covers playing, searching and browsing; no route depends on Clerk,
   the database or analytics keys to render.

## Guardrails

- One theme value, one class token (see `lib/themes.ts`).
- Header is the wordmark plus exactly three icons.
- `/settings` is device-local; account surfaces live in Profile.
- New UI uses `.eyebrow` for meta labels and `font-display` for titles; no new gradients.
