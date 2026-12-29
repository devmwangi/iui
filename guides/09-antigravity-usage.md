# 09 — Working with Antigravity on IUI

## Context discovery

Antigravity loads the root `AGENTS.md`, `.agents/rules/*.md`, and skills under `.agents/skills/<name>/SKILL.md`. Keep always-on rules short and stable; use skills for task-specific procedures. This repository uses the current `.agents/` spelling.

## Recommended session start

Ask Antigravity to:

1. Read `AGENTS.md`, `PRODUCT.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `ROADMAP.md`, and `guides/00-start-here.md`.
2. Inspect the actual repository, current lockfile, available commands, and existing code before changing anything.
3. Summarize the current state and identify the smallest useful next vertical slice.
4. Verify the official docs and license for any proposed new dependency.
5. Write a short plan and list risks/tests before implementation.

## Suggested four-agent split for substantial features

Use distinct scopes and have one integrator own shared contracts:

- **Architecture/integration lead:** domain boundaries, API/event contracts, ADRs, final integration.
- **Backend/runtime engineer:** API, persistence, orchestration, tool authorization, migrations.
- **Frontend/SDK engineer:** Studio/React SDK/renderer implementation against approved contracts.
- **Security/quality engineer:** threat model, tenant tests, contract tests, regression review.

Do not let agents independently invent the same event schema or modify the same core contract in parallel. The architecture/integration lead publishes the contract first; other agents implement against it.

## First prompt to Antigravity

```text
Read AGENTS.md and the IUI product, architecture, stack, research, and MVP acceptance documents.
Do not begin by generating the whole monorepo. First inspect the current repository and verify current upstream package versions, peer requirements, protocol support, and licenses from official sources.
Produce a concise foundation validation report and a dependency/adoption plan. Then propose the smallest vertical slice that proves: one assistant, one model provider, one authorized tool, one streamed conversation, one validated generative UI surface, and one user action round-trip. Include the same runtime being consumable through a React SDK and a Studio-managed embed. Identify required contracts, migrations, security controls, and tests. Do not write application code until the plan is reviewed.
```

## Work rules

- Use `/architecture-first` before a significant architecture change.
- Use `/build-vertical-slice` for an end-to-end feature.
- Use `/add-provider-adapter` for model/agent/protocol integrations.
- Use `/add-generative-ui-component` for new UI catalog entries.
- Use `/security-review` before merging auth, tools, embed, upload, or tenancy changes.
- Use `/verify-change` before marking work complete.

## Avoid agent failure modes

- No huge one-shot prompt asking the agent to build the entire platform.
- No fabricated package APIs; inspect installed types and official docs.
- No stale setup snippets copied from old blog posts.
- No silently replacing the chosen architecture with a favorite framework.
- No unreviewed generated code in the browser.
- No claiming a task passed tests without running them and reporting actual results.
