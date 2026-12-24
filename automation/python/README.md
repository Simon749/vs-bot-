# Python visible-input worker

Status: NOT STARTED. Phase 3 (HC-030 to HC-038).

Planned: a separate process that receives JSON-line commands from the orchestrator and performs visible keyboard and mouse input with PyAutoGUI. It must verify VS Code is in the foreground before any keystroke (SR-06) and keep the fail-safe enabled (SR-07).

No Python code exists yet. requirements.txt lists the dependencies that will be pinned when Phase 3 starts.
