# Changelog

## 0.1.2 — decisions and human typing model
- Accepted ADR-002 (SQLite via built-in node:sqlite from Phase 4; verified working on Node 24), ADR-003 (single package), ADR-007 (human-like typing with random, capped, corrected mistakes, disclosed in reports).
- Replaced docs/DEMO_MODE.md with docs/HUMAN_TYPING_MODEL.md.
- Added Phase 3 tasks HC-039 to HC-042.
- Default execution mode is now `demonstration` (human-like mistakes on); `development` disables them.
- Verified on Linux (Node 24.24.0): `pnpm check` exit 0, 30 of 30 tests. Removed the deprecated `baseUrl` setting from tsconfig.

## 0.1.1 — restructured foundation (verified on Linux, not yet on Windows)
- Verified on Linux with Node 24.24.0 and pnpm 9.15.0: typecheck, 30 tests, production build. See PROGRESS_TRACKER E-1.
- Fixed during verification: readonly type in the folder-picker options.
- Restructured root folder: config, docs, source, tests, workflow and sample placeholders.
- Declared all dependencies in package.json. Previous commands installed them outside the manifest.
- Switched main and preload bundles to CommonJS for sandboxed preload (ADR-006).
- Added IPC contract (src/shared), validated settings rules, path security module, JSON store with atomic writes, structured logger, single-instance lock, navigation and window-open restrictions.
- Added unit tests for paths, settings and logging.
- Added progress tracker, development plan, decisions log, safety requirements, testing, Windows smoke test, task format, demonstration-mode rules and agent rules.

## 0.1.0 — initial scaffold
- Electron, React and TypeScript starter with native folder picker and placeholder dashboard.
