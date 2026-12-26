# HumanCode Studio — Progress Tracker

This file is the single source of truth for what is done. It follows three rules:

1. **No stage is skipped.** Phases run in order. A phase opens only when every task in the previous phase is `DONE` and its gate is passed.
2. **No task is marked `DONE` without evidence.** Evidence is a command output, a test name, a screenshot path or a log excerpt. "Looks right" is not evidence.
3. **Nothing is assumed.** If a task was written but not run, it is `IMPLEMENTED — UNVERIFIED`, not `DONE`.

## Status legend

| Status | Meaning |
|---|---|
| `TODO` | Not started. |
| `IN PROGRESS` | Being worked on now. Only one task is in progress at a time. |
| `IMPLEMENTED — UNVERIFIED` | Code or document exists, but its check has not been run on the target platform. |
| `DONE` | Verified. Evidence column is filled in. |
| `BLOCKED` | Cannot continue. Reason is written in the notes column. |

## Current position

- **Current phase:** Phase 2 — VS Code bridge. Phase 1 gate closed on 2026-12-26 (HC-010 PASS).
- **Current task:** HC-022 (workspace detection and file listing, scoped to the project root).
- **Verified platform:** Windows 10 Pro build 19045 (Node 24.15.0, pnpm 9.15.0) and Linux (Node 24.24.0, pnpm 9.15.0). The packaged installer is not yet verified (HC-075).
- **Next gate:** Phase 2 gate (HC-020 to HC-026).
- **Decisions:** ADR-002, ADR-003 and ADR-007 are accepted (see Decisions section).

---

## Phase 0 — Repository and decisions

Goal: the repository is reproducible and every architectural choice is written down.

**E-1 — HC-P0-01 evidence (Linux, Node 24.24.0, pnpm 9.15.0):**
- `pnpm install` — 373 packages added, Electron binary download skipped (network allowlist). Engine check enforced Node 24.
- `pnpm typecheck` — exit 0, no errors. (One readonly-type error was found and fixed during this run.)
- `pnpm test` — 4 files, 30 of 30 tests passed.
- `pnpm build` — main, preload and renderer built. Preload is CommonJS (`require("electron")`). Renderer HTML uses relative `./assets` paths.
- `pnpm check` — exit 0.

**E-2 (0.1.2, Linux):** `pnpm check` exit 0 again after decisions update. 30 of 30 tests pass.

Not verified by this evidence: anything that needs Windows, a running Electron window, the native folder picker, or the packaged Content-Security-Policy.

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-P0-01 | Restructure root folder: config, docs, source, tests, placeholders | `DONE` (Linux) | Evidence E-1 below. Windows verification is tracked separately as HC-001. |
| HC-P0-02 | Architecture decisions recorded in docs/DECISIONS.md | `DONE` | ADR-001 to ADR-007 present. Items marked *Pending* need your approval. |
| HC-P0-03 | Git repository initialised, initial commit made | DONE | Initial commit `5c55842` pushed to `origin/main`. 66 files changed, 6327 insertions. |
| HC-P0-04 | Lockfile `pnpm-lock.yaml` generated and committed | `DONE` (Windows) | Committed (tracked in git, included in `5c55842`). Windows: `pnpm install --frozen-lockfile` PASS (S-03) and the lockfile is unchanged (`git status` does not list it). Evidence: `docs/evidence/HC-010-2026-12-26.md`. |

**Phase 0 gate:** PASSED. HC-P0-01 to HC-P0-04 are `DONE`.

---

## Phase 1 — Foundation

Goal: a Windows desktop app that launches, stores a validated project folder, and persists settings with no unsafe filesystem access from the renderer.

Source: docs/PHASE1_TASKS.md has the full acceptance criteria.

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-001 | Install dependencies and run `pnpm dev` on Windows 10/11 | DONE | Terminal output confirmed Vite and Electron build. Window opened successfully. |
| HC-002 | Verify dashboard renders with no console errors | DONE | DevTools console shows only expected dev warnings (React DevTools, insecure CSP in dev). No red errors. |
| HC-003 | Verify secure IPC: renderer cannot reach `require`, `process`, `fs` | DONE | DevTools console output: `typeof require` → `'undefined'`, `typeof process` → `'undefined'`. Renderer is sandboxed. |
| HC-004 | Project path validation (absolute, exists, directory, not root, not home) | DONE | Windows: `pnpm exec vitest run` passed 10/10 path tests (including symlink resolution with Windows 8.3 short path handling). |
| HC-005 | Project registration and removal | DONE | Windows: `pnpm exec vitest run` passed 11/11 state persistence and removal tests. |
| HC-006 | Persistent settings with validated ranges | DONE | Windows: `pnpm exec vitest run` passed 7/7 settings validation tests. |
| HC-007 | Structured logging without source content | DONE | Windows: `pnpm exec vitest run` passed 2/2 logger tests. |
| HC-008 | Unit and integration tests | DONE | Windows: `pnpm exec vitest run` — 4 files, 30 of 30 tests passed. |
| HC-009 | Windows startup checks (Node version, pnpm, write access to data dir) | DONE | `.\scripts\check.ps1` executed successfully. Environment and write access verified. |
| HC-010 | Windows smoke-test checklist completed | `DONE` | Evidence: `docs/evidence/HC-010-2026-12-26.md`, verdict PASS. Windows 10 Pro build 19045, Node 24.15.0. Automated S-01 to S-12 all PASS; manual M-01 to M-12 all PASS (tester-confirmed). Packaged checks (`-Package`) not run; they belong to HC-075. |
| HC-011 | `pnpm build` completes with no errors | DONE (Windows) | Verified via `.\scripts\check.ps1`: `electron-vite build` completed successfully (main, preload, renderer). |
| HC-012 | Confirm no automation runs and no project files change in Phase 1 | DONE | Evidence: `Get-FileHash samples\demo-portfolio\index.html` before and after app session matched (`1680DB01...`). `git status` confirmed no modifications to `samples/` or `src/`. |

**Phase 1 gate:** PASSED 2026-12-26. HC-001 through HC-012 are `DONE` (HC-010 evidence: docs/evidence/HC-010-2026-12-26.md).

---

## Phase 2 — VS Code bridge

Goal: the app and VS Code exchange authenticated messages. The app can list, open, create and save files inside the selected project.

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-020|Create CodingBot Bridge extension scaffold ( extensions/vscode-codingbot )|DONE (started before the Phase 1 gate closed; see gate note)|Scaffold created: package.json, tsconfig.json, src/extension.ts, .vscodeignore, .gitignore, README.md. `npm install` added 4 packages (0 vulnerabilities). `npm run compile` produced out/extension.js (2417 bytes). Commands registered: codingbot.startBridge, codingbot.stopBridge.|
| HC-021 | Loopback-only WebSocket server with per-session token | `DONE` | Windows 10 Pro build 19045 (Node 24.15.0): `npm ci` 0 vulnerabilities; `npm test` 7 of 7 pass, exit 0. Includes the SR-05 host check (`127.0.0.1`). Linux (Node 24.24.0): 7 of 7 pass. |
| HC-022 | Workspace detection and file listing (scoped to project root) | `IMPLEMENTED — UNVERIFIED` | Protocol 0.2.0. `workspace_info` reports the open VS Code folders. `open_project` accepts a root only when it matches an open workspace folder. `list_files` is confined to that root: `..`, absolute paths and links leaving the root are refused; links are reported, not followed; cap 2,000 entries, depth 10. Windows 10 Pro build 19045: `npm test` 27 of 27 pass, exit 0. Still pending: a live check inside VS Code (the `vscode.workspace` wiring has not run yet; live check tools added (dev-only token copy and `tools/bridge-check.js`); the check itself is not yet run. |
| HC-023 | Open, create and save files; report success or failure per operation | `TODO` | Save is confirmed by re-reading the file, not by assuming. |
| HC-024 | Active-editor reporting | `TODO` | |
| HC-025 | Reject any path outside the selected project root | `TODO` | Test with `../` and absolute paths. |
| HC-026 | Phase 2 acceptance test: navigate a project with HTML, CSS and JS | `TODO` | |

**Gate note:** HC-020 and HC-021 were started before the Phase 1 gate closed. The gate closed on 2026-12-26 (HC-010 PASS), so HC-022 onward may now begin.

**Phase 2 gate:** HC-020 through HC-026 are `DONE`.

---

## Phase 3 — Visible typing engine (Python)

Goal: the bot types supplied code visibly into the correct VS Code window, with configurable timing and an emergency stop.

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-030 | Python worker process with JSON-line protocol and version handshake | `TODO` | automation/python/ contains a README only. |
| HC-031 | Verify VS Code is the foreground window before every keystroke batch | `TODO` | Refuse to type if focus is wrong (SR-06). |
| HC-032 | Typing profiles: consistent, variable, teaching | `TODO` | Timing is scheduled per character with bounded variation, not one fixed delay. |
| HC-033 | Line pauses, file-switch pauses and thinking pauses | `TODO` | Values come from Typing Studio settings. |
| HC-034 | Indentation, tabs and newlines handled correctly for HTML, CSS and JS | `TODO` | Test with a fixture file; compare the saved output byte-for-byte. |
| HC-035 | Cursor movement, scrolling, file switching | `TODO` | |
| HC-036 | Emergency stop (hotkey and dashboard button) | `TODO` | Immediate. PyAutoGUI fail-safe kept enabled (SR-07). |
| HC-037 | Pause stops at the next safe action boundary | `TODO` | Not mid-keystroke. |
| HC-038 | Phase 3 acceptance: visibly type a supplied file into the right VS Code tab | `TODO` | Screen recording as evidence. |
| HC-039 | Seeded mistake generator (types and rates per ADR-007 and HUMAN_TYPING_MODEL.md) | `TODO` | Unit tests: same seed gives same mistakes; caps respected. |
| HC-040 | Detection by comparison with intended text, using the bot's key log before the extension exists | `TODO` | Test: injected mistake is detected on the correct line. |
| HC-041 | Human-like correction (noticing pause, backspace to the first difference, retype) | `TODO` | Evidence: screen recording showing a typo and its fix. |
| HC-042 | Save-time verification: file must equal intended text; failure restores backup | `TODO` | Test: a deliberately uncorrected file fails the step. |


**Phase 3 gate:** HC-030 through HC-042 are `DONE` (including the mistake-engine tasks HC-039 to HC-042 added by ADR-007).

---

## Phase 4 — Workflow orchestration and endurance

*IDs moved from HC-040–047 to HC-400–407 because HC-040–042 were already used by Phase 3 (typing mistakes). HC-043–050 would collide with Phase 5.*

Goal: run a multi-file workflow from a JSON file, pause and resume it, and survive a long session.

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-400 | Workflow JSON schema and validator | `TODO` | Specification in docs/TASK_FORMAT.md. |
| HC-401 | Execution state machine: IDLE, PREPARING, RUNNING, PAUSED, FAILED, STOPPED, COMPLETED | `TODO` | Unit-tested transitions. Invalid transitions rejected. |
| HC-402 | Task queue with retry limits per step | `TODO` | |
| HC-403 | Checkpoint after every completed step | `TODO` | |
| HC-404 | Resume from checkpoint after restart; verify file contents before resuming | `TODO` | Never assume saved state is still accurate (SR-10). |
| HC-405 | SQLite migration from JSON store (ADR-002, needs approval) | `TODO` | |
| HC-406 | Session history and step-level execution log | `TODO` | |
| HC-407 | Endurance test: 10-hour unattended session, with at least one forced crash and resume | `TODO` | Evidence: session log showing crash point, resume point and final verification. |

**Phase 4 gate:** HC-400 through HC-407 are `DONE`.

---

## Phase 5 — Browser verification

Goal: start a local server, open the site in an external browser, and detect page errors.

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-050 | Development server adapter: detect Live Server, fall back to a built-in static server | `TODO` | |
| HC-051 | Wait-for-URL with timeout | `TODO` | |
| HC-052 | Playwright browser run: load, console errors, failed requests | `TODO` | Playwright installed in this phase only. |
| HC-053 | Screenshot capture with stored paths in SQLite | `TODO` | |
| HC-054 | Button and link interaction tests | `TODO` | |
| HC-055 | Responsive check at three viewport widths | `TODO` | |
| HC-056 | Phase 5 acceptance: build samples/demo-portfolio, open it, report PASS/FAIL | `TODO` | |

**Phase 5 gate:** HC-050 through HC-056 are `DONE`.

---

## Phase 6 — Error detection and correction

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-060 | HTML validation (html-validate) | `TODO` | |
| HC-061 | CSS validation (Stylelint) | `TODO` | |
| HC-062 | JavaScript validation (ESLint) | `TODO` | |
| HC-063 | Correction rules with `canAutoFix` flag | `TODO` | Only tested rules may auto-apply. |
| HC-064 | Backup before every correction (SR-03) | `TODO` | |
| HC-065 | Re-test after every correction | `TODO` | |
| HC-066 | Approval prompt for any correction not on the approved list | `TODO` | |
| HC-067 | Phase 6 acceptance: fix a predefined set of errors without changing unrelated code | `TODO` | Diff evidence required. |

**Phase 6 gate:** HC-060 through HC-067 are `DONE`.

---

## Phase 7 — Dashboard completion and packaging

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-070 | Typing Studio complete | `TODO` | |
| HC-071 | Project management complete | `TODO` | |
| HC-072 | Session history view | `TODO` | |
| HC-073 | Real-time activity feed | `TODO` | |
| HC-074 | Workflow import and export | `TODO` | |
| HC-075 | NSIS installer built and installs on a clean Windows account | `TODO` | |

**Phase 7 gate:** HC-070 through HC-075 are `DONE`.

---

## Phase 8 — Educational mode

| ID | Task | Status | Evidence / notes |
|---|---|---|---|
| HC-080 | Lesson workflow templates | `TODO` | |
| HC-081 | Step-by-step explanations shown beside the session | `TODO` | |
| HC-082 | Lesson-specific debugging demonstrations, using the human-like typing model (HC-039 to HC-042) | `TODO` | See docs/HUMAN_TYPING_MODEL.md. |
| HC-083 | Learner progress records | `TODO` | |
| HC-084 | Exercises | `TODO` | |

**Phase 8 gate:** HC-080 through HC-084 are `DONE`.

---

## Decisions

All three previously open decisions are now `Accepted` in docs/DECISIONS.md, decided by the assistant on your delegation:

| ID | Decision | Status |
|---|---|---|
| ADR-002 | JSON store now, built-in SQLite from Phase 4 | Accepted |
| ADR-003 | Single package; extension and Python worker have their own manifests | Accepted |
| ADR-007 | Human-like typing with random, capped, corrected mistakes; disclosed in reports | Accepted |

You can overrule any of them by editing docs/DECISIONS.md, which requires updating the affected tasks in this tracker.
