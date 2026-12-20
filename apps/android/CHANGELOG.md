# Changelog

## [3.3.2] - 2026-12-21

### 🧹 Changed

* Moved GitHub issue templates and Dependabot config to the root `.github/`.
* Removed stale nested Android workflows, old badges, outdated builds note, root `ARCHITECTURE.md` stub and old `git-tags.sh`.
* Updated docs for the `apps/` layout and noted the native app separately from the legacy Capacitor wrapper.

## [3.3.1] - 2026-12-21

### 🧹 Changed

* Moved `android/`, `api/` and `web/` under `apps/` so every runnable app has one clear home.
* Updated CI workflows, Docker files, Render config, scripts, docs and path-sensitive tests for the new layout.
* Added a repository map to the root README and AGENTS guide.

## [3.2.5] - 2026-12-21

### 🛠️ Fixed

* Feed and home card titles now use two lines by default, so long titles stop showing as "...".
