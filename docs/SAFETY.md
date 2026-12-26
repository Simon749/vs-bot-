# Safety Requirements

The bot acts on your real Windows environment. These requirements are part of the phase in which each feature is first built.

| ID | Requirement | Phase | Status |
|---|---|---|---|
| SR-01 | Renderer has no Node, Electron or filesystem access (contextIsolation, sandbox, no nodeIntegration) | 1 | Implemented |
| SR-02 | Project folders are validated: absolute, existing, real path, not a drive root, not the home folder | 1 | Implemented |
| SR-03 | Back up a file before modifying it | 6 | TODO |
| SR-04 | All file operations confined to the project root, including after symlink resolution | 2 | Implemented in extension (HC-022); Windows run pending |
| SR-05 | Bridge binds to loopback only and requires a per-session token | 2 | TODO |
| SR-06 | Refuse to send keystrokes unless the expected application is in the foreground | 3 | TODO |
| SR-07 | Emergency stop is immediate; PyAutoGUI fail-safe stays enabled | 3 | TODO |
| SR-08 | No shell commands from workflow content; allowlisted commands only | 4 | TODO |
| SR-09 | Logs record identifiers and counts, never source-code contents or secrets | 1 | Implemented |
| SR-10 | Resume verifies file contents against checkpoints before continuing | 4 | TODO |
| SR-11 | File deletion requires explicit confirmation | 4 | TODO |
| SR-12 | Simulated typing mistakes only in files the workflow directs the bot to write; capped per file and per 100 characters; always corrected before save; disclosed in every session report (ADR-007) | 3 | Accepted, TODO |
| SR-13 | Window cannot open new windows or navigate away from the app | 1 | Implemented |
| SR-14 | Single running instance (prevents state.json races) | 1 | Implemented |

## What the bot will never do

- Access files outside the selected project folder.
- Read or send secrets, credentials or unrelated personal files.
- Make changes to a project that is not registered and selected.
- Present automated work as unassisted human work. Every session report discloses automation and simulated mistakes (ADR-007).
- Inject mistakes into files the workflow did not direct it to write.
- Save a file that still contains an uncorrected mistake.
