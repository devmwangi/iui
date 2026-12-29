# ADR-0001: Hybrid Infrastructure + Assistant Platform

- Status: Accepted
- Date: 2026-12-29
- Owner: Dev Mwangi
- Sponsorship: TerraSept Solutions

## Context

IUI must serve developers embedding interactive AI in existing software and organisations deploying assistants without building the entire frontend. Building two disconnected products would duplicate orchestration, security, state, and maintenance.

## Decision

IUI is one platform with two product surfaces: **Infrastructure** (SDKs, APIs, protocols, renderers, integrations) and **Studio/Cloud** (assistant configuration, deployment, management, and operations). Both use one shared runtime and domain model.

## Consequences

- Runtime contracts must not depend on Studio or a particular React component library.
- Studio is a client/control plane for the runtime, not a parallel agent implementation.
- MVP must prove both developer-first and organisation-first paths through the same assistant.
- Product scope is broader than a basic knowledge chatbot; application context and interactive UI are key differentiators.
