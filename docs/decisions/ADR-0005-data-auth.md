# ADR-0005: PostgreSQL-First Data Plane and Adapter-Based Identity

- Status: Accepted with implementation validation
- Date: 2026-12-29

## Context

Hosted and self-hosted deployments need a simple operational footprint, strong relational constraints, auditability, and initial vector retrieval. Identity needs organisation membership and future enterprise integrations.

## Decision

Use PostgreSQL as the primary database and pgvector for initial retrieval. Use Drizzle for typed schema/migrations. Evaluate Better Auth for authentication, sessions, and organisation primitives. IUI owns tenant authorization, project/assistant permissions, tool capabilities, retention, and audit semantics.

## Consequences

- Start with one database, not separate relational and vector stores.
- Tenant scope must be mandatory in repository/service APIs and covered by cross-tenant tests.
- SSO feature availability and commercial prerequisites must be verified before enterprise promises.
- Storage/provider interfaces preserve migration options.
