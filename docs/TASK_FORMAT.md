# Workflow Task Format

Status: specification. The executor is built in Phase 4. Until then, these files are documentation only and are not run.

Workflows are JSON files. You can create many of them without changing the application.

## Top-level fields

| Field | Required | Meaning |
|---|---|---|
| `formatVersion` | yes | Must be `1`. |
| `name` | yes | Display name. |
| `mode` | yes | `development` (no mistakes) or `demonstration` (human-like mistakes, ADR-007). |
| `project` | yes | `{ "directory": "<absolute path>" }`. Must be a registered project. |
| `settings` | no | Overrides for typing settings. Same bounds as the dashboard. |
| `sources` | no | Named source files, relative to the workflow file. |
| `steps` | yes | Ordered list of steps. |

## Step fields

Every step has `id` (unique), `action`, and optional `retries` (0–3, default 1) and `timeoutMs`.

## Allowed actions (Phase 4 scope)

| Action | Parameters | Verified by |
|---|---|---|
| `open_project` | none | Bridge reports the expected workspace |
| `create_file` | `path` | File exists, empty |
| `open_file` | `path` | Active editor path matches |
| `type_code` | `path`, `source` | Visible typing completed; file content matches source |
| `save_file` | `path` | File re-read; content matches the editor |
| `pause` | `ms` | Elapsed time |
| `start_dev_server` | `adapter` (`live-server` or `builtin`) | URL responds (Phase 5) |
| `test_website` | `url`, `checks` (Phase 5) | Report generated |

Any other action is rejected by the validator. There is no action that runs shell commands.

## Example

See workflows/examples/portfolio.workflow.json. It is a specification example. It becomes executable in Phase 4.
