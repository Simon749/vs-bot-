# CodingBot Bridge (VS Code extension)

Status: Phase 2 in progress. HC-020 (scaffold) and HC-021 (loopback server with token auth) are done. HC-022 (workspace detection and file listing, scoped to the project root) is implemented and tested on Linux; Windows and a live VS Code check are pending. HC-023 to HC-026 not started (see docs/PROGRESS_TRACKER.md).

## Requests (protocol 0.2.0)
- `workspace_info`: returns `workspaceFolders` (what VS Code has open) and `projectRoot` (null until opened).
- `open_project` `{ root }`: accepts the project folder only if it matches an open VS Code workspace folder. Refused otherwise.
- `list_files` `{ dir? }`: lists the project, or a folder inside it. Paths are relative with forward slashes. Links are reported, not followed.

Errors are short codes (for example `workspace-mismatch`, `outside-project-root`). They never contain file contents.

## Commands
- `npm install`: install dependencies from `package-lock.json`.
- `npm run compile`: compile TypeScript to `out/`.
- `npm test`: compile, then run the Node test runner over `out/test/**/*.test.js`.

## Security (SR-05)
- The server binds to `127.0.0.1` only.
- The first message from every client must be `{ "type": "auth", "token": ... }`.
- A wrong or missing token closes the connection.
- A new token is generated on every server start.
