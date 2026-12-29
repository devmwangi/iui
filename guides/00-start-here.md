# 00 — Start Here: Build IUI Without Rebuilding the Ecosystem

## Objective

Get to a working foundation quickly while keeping the architecture portable and secure. The first deliverable is an end-to-end slice, not a huge scaffold or a collection of empty packages.

## Required reading

Read the root `AGENTS.md`, `PRODUCT.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, and `docs/specs/MVP_ACCEPTANCE.md`. Then review `docs/research/FOUNDATIONS_LANDSCAPE.md`.

## Recommended first sequence

1. Inspect the actual repository state and toolchain. Do not assume files or packages exist.
2. Verify current LTS Node.js, pnpm, TypeScript, NestJS, Next.js, assistant-ui, AI SDK, A2UI, Drizzle, Better Auth, and PostgreSQL compatibility.
3. Create a short implementation plan and ADR updates if current packages differ from the recommendations.
4. Scaffold a minimal pnpm/Turborepo workspace with `apps/api`, `apps/studio`, `packages/contracts`, and `packages/sdk-react` only. Do not create every planned package as an empty placeholder.
5. Bring up PostgreSQL locally and implement the minimum organisation/project/assistant/conversation/run schema.
6. Implement one provider adapter and one streaming run endpoint.
7. Connect assistant-ui to the IUI endpoint through a custom runtime/transport adapter.
8. Implement one typed tool and one structured UI surface/action round-trip.
9. Prove the same assistant works in a bare React example.
10. Add the Studio create/configure/publish flow and public embed after the core contracts work.

## First spike gates

### Spike A — chat shell + runtime

- assistant-ui can consume the IUI backend without IUI adopting assistant-ui message objects as its public API.
- The stream supports partial text, tool lifecycle, errors, cancellation, and final completion.
- A refresh/reconnect does not lose a persisted conversation.

### Spike B — generative UI

- Render one A2UI surface through the official React renderer/custom catalog.
- Return one safe user action to the backend.
- Compare the same scenario in json-render before locking the renderer.
- Model output never becomes executable source code.

### Spike C — secure tool

- One allowlisted tool is invoked server-side.
- Tool arguments and results are schema validated.
- Tenant, assistant, principal, and capability policy are checked.
- An idempotency key and audit event are recorded.

## Do not do yet

Do not create a workflow canvas, plugin marketplace, custom LLM gateway, custom vector database, custom chat UI library, native mobile clients, or a new public protocol. Do not split into microservices. Do not install a package merely because an agent suggests it; check the research register and license.

## Definition of the first milestone

The milestone is complete only when the acceptance flow in `docs/specs/MVP_ACCEPTANCE.md` works from a real browser through the same runtime, with tests proving tenant and tool boundaries.
