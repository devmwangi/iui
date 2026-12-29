# 02 — Upstream Adoption Playbook

## Adoption hierarchy

1. **Use a maintained package** for commodity functionality with a stable API.
2. **Use a protocol/SDK** when interoperability is the goal.
3. **Copy source components** when product differentiation requires visual control and the license permits it.
4. **Fork** only when a documented patch cannot be delivered upstream or through an extension point.
5. **Reimplement** only when no suitable foundation exists or the existing design creates unacceptable security, licensing, reliability, or portability risk.

## Before adding a dependency

Record:

- Exact package and version.
- Official repository and docs.
- License for the exact package and relevant source directory.
- Last meaningful release/activity and security advisories.
- Node/React/TypeScript peer requirements.
- Bundle/runtime impact.
- Whether it locks IUI to a cloud vendor or framework.
- Which IUI interface will isolate it.
- How to replace or migrate it.

## When copying components

- Copy only the necessary files, not whole directories by default.
- Keep copyright/license headers and the upstream license text when required.
- Record upstream file URL and commit SHA/tag in `THIRD_PARTY_AND_LICENSES.md`.
- Remove upstream branding and sample data, not legal notices.
- Re-theme to IUI's design system.
- Add accessibility, security, and behavior tests.
- Assign IUI ownership and maintenance; don't depend on archived source registries at runtime.

## Mandatory review cases

Stop and ask for a human/legal decision before adding:

- SSPL, AGPL, GPL, Commons Clause, BSL, source-available, or custom licenses.
- A project with SaaS/multi-tenant restrictions or mandatory branding.
- An SDK whose hosted tier is required for critical self-hosted functionality.
- A framework with dual licensing or enterprise-only source directories.
- Code copied from a competitor platform.

## IUI examples

- assistant-ui: package + adapter.
- shadcn/ui: copy-in source.
- Tool UI: selected MIT source adaptation, maintain locally because repository is archived.
- A2UI: protocol/renderer SDK, not a wholesale IUI application dependency.
- MCP: official SDK behind integration boundary.
- Dify/Chatvia: competitive research only unless a license review approves a narrow use.
