# Phase 1 — Foundation tasks

The authoritative status is in docs/PROGRESS_TRACKER.md. This file keeps the acceptance criteria.

## Goal
A Windows desktop app launches, shows the dashboard, stores validated project folders, persists settings, and exposes only a small typed API to the renderer.

## Acceptance criteria
1. `pnpm dev` launches the desktop app on Windows.
2. The dashboard renders with no console errors.
3. The folder picker opens, and cancelling is handled.
4. A selected, valid folder is stored and listed.
5. The renderer has no `require`, `process` or filesystem access.
6. `pnpm build` completes.
7. No automation runs and no project files are modified.

## Out of scope
Python and PyAutoGUI, the VS Code extension, the typing engine, Live Server, Playwright, automated correction.
