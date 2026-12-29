---
name: architecture-first
description: "Use before significant IUI architecture, domain model, protocol, package-boundary, or technology decisions. Produces a concise plan and ADR rather than coding prematurely."
---

# Architecture First

1. Read `AGENTS.md`, `PRODUCT.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, and the relevant guide.
2. Inspect current code, package manifests, lockfile, tests, and existing ADRs.
3. Define the user problem and product surface (Infrastructure, Studio/Cloud, or shared runtime).
4. Identify the smallest domain contract and existing upstream foundation that addresses it.
5. Verify official docs, current maintenance state, compatibility, security notes, and exact license.
6. Compare at least one alternative when the choice affects public API, data storage, protocol, or major dependency.
7. State boundaries, data flow, failure modes, security impact, migration/rollback, and test plan.
8. Update or add an ADR under `docs/decisions/` if the decision is durable.
9. Do not introduce microservices, duplicate standards, or new packages without a concrete need.
10. Present the plan and wait for the user when the decision changes a major product commitment; otherwise proceed with the smallest reversible implementation.
