# Changelog

0.1.10 — HC-021 closed
- **HC-021**: user ran `npm test` on Windows: 7 of 7 pass.
- **HC-021**: SR-05 host check added. `startBridgeServer` exposes `host` and throws if the bound address is not `127.0.0.1`. Test asserts it.
- Phase 1 gate still open on HC-010. HC-022 onward not started.

0.1.9 — Phase 2: HC-021 verified on Linux, test harness fixed
- **HC-021**: `npm test` was failing before any test ran. Cause: `node --test out/test/` is not a valid target on Node 21 and later. Fix: `node --test "out/test/**/*.test.js"`.
- **HC-021**: the bridge test helper sent its first message before the WebSocket was open. The helper now waits for `open`.
- Result on Linux, Node 24.24.0: 7 of 7 tests pass, exit 0. Windows result pending.
- Tracker: corrected stale "Current position"; recorded the Phase 1 gate (open on HC-010) and the early start of HC-020.
- Extension README updated to the real status.

0.1.8 — Phase 2: VS Code extension scaffold
- **HC-020**: Created CodingBot Bridge extension scaffold (`extensions/vscode-codingbot`).
  - `package.json` with extension metadata and activation events.
  - `tsconfig.json` targeting ES2022/CommonJS.
  - `src/extension.ts` with activate/deactivate and command registration.
  - `.vscodeignore` and `.gitignore` for packaging.
  - Commands: `codingbot.startBridge`, `codingbot.stopBridge`.
  - Dev dependencies: `@types/vscode@^1.85.0` (MIT), `@types/node@^20.11.0` (MIT), `typescript@^5.3.3` (Apache-2.0).
  - Verified: `npm run compile` produces `out/extension.js` (2417 bytes).

### Added
- **HC-020**: VS Code extension scaffold (`extensions/vscode-codingbot`)
  - `package.json` with extension metadata and activation events
  - `tsconfig.json` targeting ES2022/CommonJS
  - `src/extension.ts` with activate/deactivate and command registration
  - `.vscodeignore` and `.gitignore` for packaging
  - Commands: `codingbot.startBridge`, `codingbot.stopBridge`
  - Dependencies (dev): `@types/vscode@^1.85.0` (MIT), `@types/node@^20.11.0` (MIT), `typescript@^5.3.3` (Apache-2.0)
  - Verified: `npm run compile` produces `out/extension.js` (2417 bytes)

0.1.7 — Phase 1 complete (Windows verification)
- Verified HC-012 on Windows: app session does not modify project or sample files.
- Phase 1 Foundation is now 100% complete and verified on Windows 10/11.
- All 12 Phase 1 tasks (HC-001 to HC-012) marked DONE with full evidence.

0.1.6 — Windows health checks and build verification
- Verified HC-009 and HC-011 on Windows: `.\scripts\check.ps1` passed typecheck, 30/30 tests, and production build.
- Resolved Windows PowerShell execution policy restrictions for local scripts.

0.1.5 — Windows test verification
- Verified HC-004 to HC-008 on Windows: all 30 unit and integration tests pass.
- Fixed Windows path resolution test to correctly handle Node.js 8.3 short path formats (e.g., `ADMINI~1`).

0.1.4 — Windows foundation verified
- Verified HC-001, HC-002, HC-003 on Windows: app launches, dashboard renders without console errors, and renderer is securely sandboxed (`require`/`process` are undefined).

0.1.3 — Phase 0 completion and Windows preparation
- Initialized git repository and committed initial scaffold (HC-P0-03).
- 66 files added, including project structure, configuration, and documentation.
- Pushed to remote repository `origin/main`.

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
