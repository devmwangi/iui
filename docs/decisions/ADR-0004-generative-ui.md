# ADR-0004: Catalog-Constrained Generative UI

- Status: Accepted with renderer spike required
- Date: 2026-12-29

## Context

IUI needs interactive forms, tables, charts, approvals, and domain-specific UI. Executing model-generated JavaScript/HTML in the host application creates a broad security and reliability risk.

## Decision

Use a declarative, schema-validated component catalog. A2UI is the primary standards candidate. Compare it against json-render in a limited spike. Components are registered by the host or IUI and render through trusted native code. User actions return typed data through an authenticated action bridge.

## Consequences

- No `eval`, dynamic import, or arbitrary HTML/JS generation in the renderer.
- Every component defines props schema, action schema, permissions, size limits, and loading/error states.
- Add a component catalog version and compatibility test.
- Keep renderer-independent UI descriptions at protocol boundaries.
