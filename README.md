# HumanCode Studio

A Windows-first desktop application for scripted coding workflows. It drives VS Code to create and edit simple HTML, CSS and JavaScript projects, then checks the result in a browser.

**Current state: Phase 2 (VS Code bridge).** The Phase 1 foundation is complete and verified on Windows. The app launches, stores validated project folders and persists settings. The VS Code bridge server exists (HC-021) but the app does not yet use it. Automation is not yet implemented.

Before you do anything else, read **docs/PROGRESS_TRACKER.md**.

## Requirements
- Windows 10 or 11 (64-bit)
- Node.js 24 LTS (`.nvmrc` is 24)
- pnpm 9 or later (enable through Corepack)
- Git

## First-time setup (PowerShell)

```powershell
git clone <your-repo-url> humancode-studio
cd humancode-studio
corepack enable
corepack prepare pnpm@latest --activate
pnpm install
```

Or run `scripts\setup.ps1`, which performs these checks and steps.

## Daily commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Run the app with hot reload |
| `pnpm typecheck` | TypeScript checks |
| `pnpm test` | Unit tests |
| `pnpm build` | Production build |
| `pnpm check` | typecheck, test and build |
| `pnpm package:win` | Windows installer in `release/` |

## Repository layout

```
src/main/          Electron main process: IPC, services, security, logging
src/preload/       Typed bridge exposed to the renderer
src/renderer/      React dashboard
src/shared/        Contracts shared by all processes
tests/             Unit and integration tests
docs/              Progress tracker, plan, architecture, safety, decisions
extensions/        VS Code CodingBot Bridge (Phase 2, placeholder)
automation/        Python visible-input worker (Phase 3, placeholder)
workflows/         Workflow JSON templates and examples
samples/           Reference site used for testing (Phase 5)
scripts/           Windows PowerShell helpers
data/              Runtime data, git-ignored
```

## Where the app stores data
- Settings and project list: `%APPDATA%\humancode-studio\state.json`
- Logs: `%APPDATA%\humancode-studio\logs\app.log`

## Safety
The app is designed to act only inside folders you select. Read docs/SAFETY.md before enabling any automation.

## Licence
Private. Not licensed for redistribution.


SHA256          1680DB01602B7C5AF0FEAC0E1791BB57656DCA37572A73B0969D28D99E3C27E7  