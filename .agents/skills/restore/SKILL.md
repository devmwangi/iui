---
name: restore
description: "Restores IUI project context from MEMORY.md and verifies current workspace state at the start of a session or after compaction."
---

# Restore Session State (`/restore`)

Use this skill at the start of a new session, after context compaction, or when resuming work on IUI.

## Procedure

1. Read `MEMORY.md` and `AGENTS.md`.
2. Inspect the actual repository structure (and `git status` / `package.json` if present) to confirm the workspace matches `MEMORY.md`. Flag any drift immediately.
3. Read only the specific architecture/backlog doc referenced by `Next task` in `MEMORY.md` (e.g., `docs/implementation/INITIAL_BACKLOG.md`).
4. Summarize briefly for the user:
   - Where the project left off (`Current phase` and `Completed`).
   - Any drift between `MEMORY.md` and the actual repository.
   - Open questions/blockers relevant to the next task.
   - The exact proposed next step (`Next task`) before making changes.
