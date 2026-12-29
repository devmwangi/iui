# ADR-0003: Adopt Existing Interaction Protocols Through Adapters

- Status: Accepted with implementation validation
- Date: 2026-12-29

## Context

AG-UI, A2UI, and MCP already cover important parts of agent/frontend communication, declarative generative UI, and external tool interoperability. A bespoke IUI-only protocol would slow adoption unless these standards prove insufficient.

## Decision

- A2UI is the primary candidate for declarative UI surfaces.
- AG-UI is an interoperability adapter for bidirectional agent/frontend events.
- MCP is an adapter for external tools/resources.
- IUI maintains an internal durable event model for tenant scope, policy, persistence, replay, and product-specific run semantics.
- Protocol conformance is tested at adapters; internal domain logic does not depend directly on external protocol classes.

## Consequences

- Run small implementation spikes before making protocol support a public compatibility promise.
- Pin supported versions and document migrations.
- Reject protocol inputs that fail validation or exceed configured resource limits.
