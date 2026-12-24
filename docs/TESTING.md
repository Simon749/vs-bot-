# Testing

## Commands

| Command | What it runs |
|---|---|
| `pnpm typecheck` | TypeScript across src/ and tests/ |
| `pnpm test` | Vitest unit suites |
| `pnpm build` | Production build of main, preload and renderer |
| `pnpm check` | typecheck, test and build in sequence. Stops at the first failure. |
| `pnpm dev` | Launches the app with hot reload |

## Suites in Phase 1

| File | Covers |
|---|---|
| tests/unit/paths.test.ts | Folder validation, symlinks, traversal, sibling-prefix bug |
| tests/unit/settings-rules.test.ts | Bounds, types, unknown values, immutability |
| tests/unit/logger.test.ts | JSON shape, level filtering |

## Test rules

- A test for a security rule must include at least one case that should be rejected.
- Tests must not write outside a temporary directory.
- A failing test is never disabled to make a phase pass. Fix the code, or record a decision in DECISIONS.md.

## Manual tests

Manual checks are listed in docs/SMOKE_TEST_WINDOWS.md and recorded with date and initials.
