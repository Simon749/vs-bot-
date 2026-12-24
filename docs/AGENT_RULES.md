# Rules for Contributors and Coding Agents

1. Read docs/PROGRESS_TRACKER.md first. Work only on the current task.
2. Do not implement a later phase, even if it looks easy.
3. Do not change an accepted decision in docs/DECISIONS.md. Propose a new ADR instead.
4. Do not mark a task `DONE` without evidence. Write the evidence into the tracker.
5. Do not delete or weaken a failing test. Fix the code or record a decision.
6. Do not add a dependency without naming it, its purpose and its licence in the commit message.
7. Do not add shell execution, network listeners or broad filesystem access without a SAFETY.md entry.
8. Keep renderer code free of Node and Electron imports.
9. Update docs/CHANGELOG.md with every merged task.
10. If something is unclear, stop and ask. Do not guess.
