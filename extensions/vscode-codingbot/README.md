# CodingBot Bridge (VS Code extension)

Status: Phase 2 in progress. HC-020 (scaffold) done. HC-021 (loopback server with token auth) implemented and tested on Linux, Windows verification pending. HC-022 to HC-026 not started, and blocked until the Phase 1 gate closes (see docs/PROGRESS_TRACKER.md).

## Commands
- `npm install`: install dependencies from `package-lock.json`.
- `npm run compile`: compile TypeScript to `out/`.
- `npm test`: compile, then run the Node test runner over `out/test/**/*.test.js`.

## Security (SR-05)
- The server binds to `127.0.0.1` only.
- The first message from every client must be `{ "type": "auth", "token": ... }`.
- A wrong or missing token closes the connection.
- A new token is generated on every server start.
