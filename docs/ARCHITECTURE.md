# HumanCode Studio — Architecture

Status: Phase 1 implemented. Later components are specified here and built in their phases.

## Purpose

A Windows desktop application that runs scripted coding workflows. It opens a project in VS Code, types supplied HTML, CSS and JavaScript with configurable human-like timing, saves and verifies each file, starts a development server, tests the site in a browser, and records everything it does.

Version 1 uses no AI model. Every action is deterministic and driven by a workflow file or a dashboard action. Intelligence is a later, optional layer (see ADR-005).

## Process model

| Process | Responsibility | Can touch the OS? |
|---|---|---|
| Electron main (Node.js, TypeScript) | Window lifecycle, IPC handlers, validation, state, logging, child processes | Yes, through validated services only |
| Renderer (React) | Dashboard, forms, progress display | No. Sandboxed, no Node APIs |
| Preload | Exposes a narrow typed API through `contextBridge` | Only the channels it lists |
| VS Code extension (Phase 2) | Workspace and editor operations | Within the VS Code API |
| Python worker (Phase 3) | Visible keyboard and mouse input | Yes, only when the orchestrator requests it |
| Playwright (Phase 5) | External browser checks | Launches its own browser |

## Layers in Phase 1

```
src/shared/            Contracts used by every process: IPC channel names, types, settings rules
src/preload/           contextBridge API (renderer-facing surface)
src/main/ipc/          IPC handlers, each wrapped to return { ok, value } | { ok, error }
src/main/services/     StateService (projects, settings), JsonStore (atomic writes)
src/main/security/     Path validation and comparison rules
src/main/logging/      Structured logger and file sink
src/renderer/src/      React views
tests/unit/            Vitest suites for security, settings and logging
```

Security-relevant logic lives in plain functions with no Electron import, so the tests run without starting Electron.

## Trust boundaries

1. Renderer to main: every IPC payload is untrusted. Handlers validate type, length and range before use.
2. Main to filesystem: every path passes `validateProjectDirectory` (absolute, existing, real path, not a root, not the home folder).
3. Main to VS Code (Phase 2): loopback only, token-authenticated, paths confined to the project root.
4. Main to Python (Phase 3): JSON lines over stdin/stdout. No shell strings are built from workflow content.

## Phase 2 onward (specified, not built)

- **Editor control:** VS Code extension (API mode) for file operations and state. Visible Python typing (visible mode) for demonstration. The orchestrator chooses the mode per step.
- **Typing model:** seeded mistake generator, detection by comparison with the intended text, human-like correction. See docs/HUMAN_TYPING_MODEL.md.
- **Orchestrator:** runs steps from a workflow file. Keeps a state machine (IDLE, PREPARING, RUNNING, PAUSED, FAILED, STOPPED, COMPLETED). PAUSED, FAILED and STOPPED are separate states.
- **Checkpoints:** written after each step. On resume, the file on disk is compared against the checkpoint before continuing.
- **Browser engine:** Playwright, independent of VS Code. Checks console, network, links, buttons, screenshots and viewport sizes.
- **Validators:** html-validate, Stylelint and ESLint, applied through a correction engine with an approval list.

## Storage

- Phase 1: `state.json` in the Electron userData folder, written atomically (temporary file, then rename). A corrupt file is renamed, not overwritten.
- Phase 4: SQLite, per ADR-002.
- Logs: `logs/app.log` in userData, JSON lines. Source-code contents are never logged.

## Modes

- **Development:** correct code only, no simulated mistakes.
- **Human-like (demonstration):** random, capped mistakes that are detected and corrected before save, disclosed in every report. Default. See docs/HUMAN_TYPING_MODEL.md and ADR-007.
