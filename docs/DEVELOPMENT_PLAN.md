# HumanCode Studio — Development Plan

Phases run strictly in order. See docs/PROGRESS_TRACKER.md for live status.

| Phase | Name | Deliverable | Gate |
|---|---|---|---|
| 0 | Repository and decisions | Git repo, ADR log, lockfile | Phase 0 gate in tracker |
| 1 | Foundation | Electron app, validated projects, persistent settings | Phase 1 gate |
| 2 | VS Code bridge | CodingBot Bridge extension, authenticated local link | Phase 2 gate |
| 3 | Visible typing engine | Python worker that types into VS Code | Phase 3 gate |
| 4 | Orchestration and endurance | JSON workflows, checkpoints, resume, 10-hour session | Phase 4 gate |
| 5 | Browser verification | Dev server, Playwright checks, screenshots | Phase 5 gate |
| 6 | Error detection and correction | Validators, approved correction rules, re-test | Phase 6 gate |
| 7 | Dashboard completion and packaging | Full UI, NSIS installer | Phase 7 gate |
| 8 | Educational mode | Lessons, explanations, exercises, progress | Phase 8 gate |

## Rules for every change

1. Work on one task ID at a time. Reference the ID in the commit message, for example `HC-004: validate project directory`.
2. A task is `DONE` only after its check runs and its evidence is written into the tracker.
3. Architectural changes require a new entry in docs/DECISIONS.md before code is written.
4. Update docs/CHANGELOG.md with each merged task.
5. If a check fails, the task goes back to `IN PROGRESS` with the failure noted. It is never moved forward.

## Definition of done for the whole product (V1)

Every line of this checklist must be backed by tracker evidence:

- [ ] Application launches on Windows 10 and 11.
- [ ] VS Code opens the selected project.
- [ ] Bot creates and switches between HTML, CSS and JS files.
- [ ] Supplied code is typed visibly, at configurable speed.
- [ ] Files are saved and re-read to confirm the save.
- [ ] Pause, resume and emergency stop work.
- [ ] Live Server, or the fallback server, starts.
- [ ] External browser opens the finished site.
- [ ] Browser errors are detected and reported.
- [ ] Predefined corrections apply and are re-tested.
- [ ] Session history and checkpoints persist across restarts.
- [ ] A 10-hour unattended session completes, including one forced crash and resume.
