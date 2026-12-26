# Windows Smoke Test (Phase 1)

**How to run:** `powershell -ExecutionPolicy Bypass -File scripts\smoke-test.ps1` (add `-Package` for the installer checks). The script runs the automated checks, asks Y/N for each manual line, and writes `docs/evidence/HC-010-<date>.md`. The checklist below is the same list the script uses.

Run on a clean Windows 10 or 11 machine. Record the date, Windows build and your initials at the bottom. A line with no tick is a failure, not a skip.

- [ ] `node --version` prints 24.x.
- [ ] `corepack enable` and `pnpm --version` succeed.
- [ ] `pnpm install` completes with no errors. `pnpm-lock.yaml` is created.
- [ ] `pnpm typecheck` passes.
- [ ] `pnpm test` passes. Record the number of tests: ____
- [ ] `pnpm build` passes.
- [ ] `pnpm dev` opens the HumanCode Studio window within 30 seconds.
- [ ] Dashboard shows the version, platform and "Packaged: no (development)".
- [ ] No errors in the DevTools console (Ctrl+Shift+I).
- [ ] In DevTools, `typeof require` and `typeof process` both return `"undefined"`.
- [ ] Projects → Add project folder opens the native folder picker.
- [ ] Cancelling the picker changes nothing and shows no error.
- [ ] Choosing a folder adds it to the list.
- [ ] Choosing the drive root (e.g. `C:\`) shows a clear error and does not add it.
- [ ] Choosing your user profile folder shows a clear error and does not add it.
- [ ] Removing a project removes it from the list.
- [ ] Closing and reopening the app keeps the project list and settings.
- [ ] Changing Characters per minute to 450 is rejected with a message; the stored value is unchanged.
- [ ] `%APPDATA%\humancode-studio\logs\app.log` exists and contains JSON lines with no file contents.
- [ ] A test folder's contents are identical before and after using the app.

Packaged build (after `pnpm package:win`):
- [ ] The installer runs and installs to a chosen folder.
- [ ] The installed app opens the dashboard (renderer loads from file, not blank).
- [ ] DevTools shows no Content-Security-Policy violations. If the window is blank, record the console error here: __________.

Tester: __________  Date: __________  Windows build: __________
