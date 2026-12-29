# ADR-0007: Primary Generative UI Renderer (`@a2ui/react` vs. `@json-render/react`)

- Status: Accepted (`Spike B / IUI-005`)
- Date: 2026-12-29
- Owner: Dev Mwangi
- Sponsorship: TerraSept Solutions

## Context

IUI needs a safe, declarative, schema-validated, catalog-constrained generative UI renderer that supports streaming updates and typed user actions back to the runtime without executing model-generated code. Two Apache-2.0 candidates were evaluated in Spike B:

- **`@a2ui/react` (`0.17.3`, Apache-2.0)** — Open, bidirectional Agent-to-User Interface protocol with multi-version surface support (`v0.9`, `v0.9.1`, `v1.0`), `createSurface` / `updateComponents` / `action` lifecycle, Zod-backed catalog schemas via `@a2ui/web_core`, and official renderers across React, Lit, Angular, and Flutter.
- **`@json-render/react` (`0.24.0`, Apache-2.0)** — Spec-first JSON-to-React renderer from Vercel Labs with `SpecStream` progressive updates and `@json-render/shadcn` prebuilt blocks, tightly aligned with React 19 / Next.js / Vercel AI SDK.

## Decision

Adopt **A2UI (`@a2ui/react` `0.17.3`, pinned behind `UiProtocolAdapter`)** as IUI's **sole primary declarative UI representation** for the MVP.

Do **not** ship `@json-render/react` alongside A2UI in MVP. Keep `UiProtocolAdapter` decoupled so a future adapter remains possible only if real customer demand justifies it.

## Comparison Summary

| Criterion | `@a2ui/react` `0.17.3` | `@json-render/react` `0.24.0` |
|---|---|---|
| License | Apache-2.0 | Apache-2.0 |
| Wire protocol & lifecycle | Formal bidirectional (`createSurface`, `updateComponents`, `action`) | Spec-first JSON tree (bring your own action transport) |
| Cross-platform portability | React, Lit, Angular, Flutter (aligns with future Web Component embed) | Primarily JS/TS / React-first |
| Streaming updates | `MessageProcessor` stateful surface patches | `SpecStream` progressive JSON parsing |
| Safety | Catalog-constrained; no code execution | Catalog-constrained; no code execution |
| Alignment with IUI mission | Strongest match for reusable multi-surface interaction infrastructure | Strongest match for Next.js-only apps |

## Consequences

- `packages/ui-catalog` will define IUI-owned Zod 4 schemas and map them to A2UI catalog definitions inside `integrations/a2ui/`.
- Unknown component types, schema versions, or oversized payloads must fail closed before reaching `@a2ui/react`.
- Action messages emitted by A2UI are treated as untrusted input and validated/authorized server-side before execution.
- Because both candidates are pre-1.0, pin exact package versions and maintain contract tests at the `UiProtocolAdapter` boundary.
