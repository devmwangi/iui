# 04 — Generative UI: Catalogs, Schemas, and Actions

## Non-negotiable security model

The model may propose **data describing a UI**. It must not supply code that the browser executes. IUI validates the data, resolves a registered component, and renders trusted local code.

## Renderer spike: A2UI vs json-render

Implement the same minimal example in both candidates:

1. A result table with sorting/filtering.
2. A short selection form with validation.
3. A chart from bounded data.
4. A user action that sends a typed payload back to the active run.
5. A progressive update while the response is streaming.

Score each on:

- Catalog extension and host-defined component support.
- Schema validation and safe failure behavior.
- Incremental update semantics.
- Focus, local input state, accessibility, and responsive behavior.
- User action round-trip and caller/user activation rules.
- Versioning and forward compatibility.
- Framework portability and adapter complexity.
- Testability and maintenance activity.

A2UI is the default candidate; json-render is a benchmark, not a second renderer to ship by default.

## Component contract

Each IUI catalog entry should define:

- Stable component type and version.
- Validated props schema.
- Optional action schema and action handler identifier.
- Permission/capability requirements.
- Maximum payload size, item count, nesting depth, and render time budget.
- Loading, empty, error, disabled, and success states.
- Accessibility and keyboard behavior.
- Telemetry metadata that avoids collecting user-entered sensitive data.

## First component set

1. Rich text/Markdown.
2. Citation list.
3. Data table.
4. Chart.
5. Form/field group.
6. Selection list.
7. Approval panel.
8. Progress/status.

Add specialized components only when a real assistant workflow requires them.

## Actions

An action payload is untrusted input. The runtime validates it, checks that the relevant surface/run/session is active, resolves the capability, checks policy and identity, and only then invokes a server-side operation. The UI component never receives arbitrary backend credentials.
