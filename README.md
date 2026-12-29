# IUI — Intelligent UI Platform

**The infrastructure for interactive AI experiences.**

IUI is a hybrid open-source and hosted platform for building, embedding, and operating AI assistants that understand application context, execute authorized tools, and render dynamic interactive interfaces.

> Initiated by **Dev Mwangi** · Sponsored by **TerraSept Solutions**

## Product shape

IUI has two product surfaces over one shared foundation:

1. **Build with IUI** — APIs, SDKs, renderers, protocols, component catalogs, and integration adapters for developers.
2. **Build on IUI** — IUI Studio and Cloud for organisations to configure assistants, knowledge, models, tools, branding, deployment, and operations.

Both surfaces use the same tenant model, assistant configuration, runtime, tool authorization, event history, and UI rendering contracts. Studio is a control plane over the same runtime, not a separate chatbot engine.

## Start here

Before changing code, read these in order:

1. [`AGENTS.md`](./AGENTS.md) — instructions for Antigravity and all contributors.
2. [`PRODUCT.md`](./PRODUCT.md) — product boundaries and target users.
3. [`ARCHITECTURE.md`](./ARCHITECTURE.md) — logical architecture and runtime boundaries.
4. [`TECH_STACK.md`](./TECH_STACK.md) — recommended foundations and adoption decisions.
5. [`ROADMAP.md`](./ROADMAP.md) — phases and explicit non-goals.
6. [`guides/00-start-here.md`](./guides/00-start-here.md) — the first engineering sequence.
7. [`docs/research/FOUNDATIONS_LANDSCAPE.md`](./docs/research/FOUNDATIONS_LANDSCAPE.md) — researched projects, licenses, and adoption guidance.

## MVP proof

The first milestone is one end-to-end vertical slice:

- Create an organisation and assistant in Studio.
- Configure one model provider and one safe tool.
- Generate a website embed.
- Send a message and stream the response.
- Execute the tool with server-side authorization.
- Render an interactive structured result.
- Submit an action from that result and continue the same run.
- Use the same assistant through the React SDK.
- Run the same stack locally through Docker Compose.

## Current status

Foundation validation is complete (29 December 2026). No application code or dependencies have been scaffolded yet. Before starting the first implementation milestone, review:

- [`docs/research/FOUNDATION_VALIDATION_REPORT.md`](./docs/research/FOUNDATION_VALIDATION_REPORT.md) — verified upstream status, compatibility, and licensing.
- [`docs/architecture/SYSTEM_ARCHITECTURE.md`](./docs/architecture/SYSTEM_ARCHITECTURE.md) — four-plane modular monolith architecture and ownership matrix.
- [`docs/architecture/DEPENDENCY_DECISIONS.md`](./docs/architecture/DEPENDENCY_DECISIONS.md) — explicit adopt / wrap / adapt / defer / avoid register.
- [`docs/architecture/IMPLEMENTATION_BLUEPRINT.md`](./docs/architecture/IMPLEMENTATION_BLUEPRINT.md) — minimal workspace, Slice 1 schema, and 12-step milestone flow.
- [`docs/architecture/TECHNICAL_RISKS.md`](./docs/architecture/TECHNICAL_RISKS.md) — security, licensing, architectural, and operational risk mitigations.
- [`docs/implementation/INITIAL_BACKLOG.md`](./docs/implementation/INITIAL_BACKLOG.md) — ordered engineering backlog with acceptance criteria.

Dependency versions must be pinned and verified in the lockfile during bootstrap. Record any changed decision in `docs/decisions/`.
