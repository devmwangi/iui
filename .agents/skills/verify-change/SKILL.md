---
name: verify-change
description: "Runs the IUI quality gate before a change is considered complete and reports real verification outcomes."
---

# Verify a Change

1. Inspect `package.json` scripts and workspace task configuration; do not guess commands.
2. Run formatting checks and lint for changed packages.
3. Run TypeScript typecheck/build for affected packages.
4. Run unit and integration tests for changed behavior.
5. Run contract/conformance tests if public APIs, protocols, tools, or component schemas changed.
6. Run Playwright/E2E if the user flow changed.
7. Check migrations are generated, reviewed, and tested against a clean database.
8. Review tenant boundaries, error paths, logging, and third-party license/provenance if dependencies/source changed.
9. Report exact commands, pass/fail results, skipped checks, and blockers.
10. Update docs and acceptance criteria; never state checks passed unless they were actually run.
