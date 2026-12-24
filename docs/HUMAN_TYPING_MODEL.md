# Human-Like Typing Model

Status: specification for Phase 3 (HC-030 to HC-042). Governed by ADR-007.

## Goal
Typing that looks and feels like a person working: varied speed, pauses before thinking, and occasional mistakes that are noticed and corrected. The final code is always the code you supplied.

## Inputs
- Intended source: the exact text the workflow supplies for each file.
- Settings: characters per minute, delay variation, line pause, file-switch pause, thinking pause, mistake rate, mistake cap per file, mode.
- A session seed (random number generator seed). It is generated once per session and written to the log.

## Mistake types
| Type | Example | Where it applies |
|---|---|---|
| Adjacent-key typo | `<hwad>` typed instead of `<head>` | Any text |
| Transposition | `teh` for `the` | Text and comments |
| Dropped character | `colr` for `color` | Text, CSS values |
| Doubled character | `functionn` | Code and text |
| Misspelled word | `recieve` for `receive` | Comments and visible text only |
| Unclosed tag or bracket | `<p>text` without `</p>` for a moment | HTML and JS, only on lines the bot will correct |

Identifiers, selectors and property names are not given spelling mistakes that could change behaviour for longer than one correction cycle. Every mistake is short-lived.

## Detection
The bot knows the intended text of the line it is typing. After each line, it compares what the editor now contains with the intended line.
- Phase 3 without the extension: the comparison uses the bot's own record of keys sent.
- Phase 2 onward: the comparison uses the editor buffer read through the extension, which is more reliable.

A mismatch is a detected mistake. The bot does not need AI to find it.

## Correction (human-like)
1. Pause for a random "noticing" delay, within configured bounds.
2. Move back to the first differing character.
3. Delete back to that point and type the intended text again.
4. Log the correction with the file, line and mistake type.

## Pacing rules
- Variation: each character delay is drawn from the profile's range, not one fixed value.
- Stalls: occasional bounded pauses, for example before a new block or after a file switch.
- Auto-closing: VS Code inserts closing tags and brackets. The typing engine must type over or skip auto-inserted characters, and this behaviour is tested in HC-034.

## Limits
- Mistakes per 100 characters: default 1, range 0–3.
- Mistakes per file: default 8, range 0–20.
- No mistake is left uncorrected at save time.

## Verification before save
The file is re-read after save. Its content must equal the intended text. Any difference fails the step, and the backup is restored (SR-03).

## Session report
Every session produces a report containing:
- the seed, mode and settings used,
- the number of mistakes and corrections, with file and line,
- the final verification result,
- this statement: "Code was typed by automation, including simulated mistakes and corrections."

## Scope
Only files the workflow directs the bot to write are affected.
