---
name: build-vertical-slice
description: "Implements an end-to-end IUI capability across API, runtime, SDK/renderer, Studio or embed, persistence, and tests without over-scaffolding."
---

# Build a Vertical Slice

1. Read `docs/specs/MVP_ACCEPTANCE.md` and identify the exact scenario being implemented.
2. Inspect repository structure and reuse existing contracts and upstream foundations.
3. Write the API/event/schema contract first and identify the owner of each change.
4. Implement the backend and persistence path with tenant and permission checks.
5. Implement the client/renderer against the approved contract; do not duplicate business logic in the browser.
6. Add observability and audit events for provider/tool/action boundaries.
7. Add unit, integration, contract, and browser tests appropriate to the slice.
8. Verify failure states, cancellation, reconnect, and idempotency where relevant.
9. Run formatter, lint, typecheck, tests, and build; report exact commands/results.
10. Update docs/ADR and summarize limitations. Do not claim unrun tests passed.
