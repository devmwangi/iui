---
name: save
description: "Persists current IUI session progress, modifications, verified commands, decisions, and next steps into MEMORY.md so future sessions can resume cleanly."
---

# Save Session State (`/save`)

Use this skill whenever finishing a task, completing a backlog item (`IUI-XXX`), making an architectural decision, or before ending a session.

## Procedure

1. Read the current `MEMORY.md` to preserve prior history.
2. Inspect the actual workspace state (modified/created files, git diff/status if git is initialized, and exact verification commands actually run).
3. Update `MEMORY.md` with concise, factual entries:
   - **Current State:** Update `Last updated`, `Current phase`, `Completed`, and `Next task`.
   - **Locked / Validated Decisions:** Add or update any durable decision (and link its ADR in `docs/decisions/` if one was added).
   - **Unresolved / Open Questions:** Remove resolved items; add any new blockers or unknowns.
   - **Modification Log:** Append a new row with `Date`, `Scope`, `Summary`, `Files Touched`, and `Verification` (never claim unrun checks passed).
4. Keep `MEMORY.md` concise and factual — do not dump raw logs or copy entire documents into it.
5. Report to the user what was saved and confirm the exact next step.
