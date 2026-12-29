# ADR-0002: Modular Monolith First

- Status: Accepted
- Date: 2026-12-29

## Context

IUI has several logical capabilities, but no evidence yet that they require independent deployment or data ownership. Premature microservices would add operational overhead before product contracts stabilize.

## Decision

Start with one modular API application, one worker process when background jobs are needed, one Studio app, and explicit internal module boundaries. Use ports/adapters and domain-owned contracts. Split services only after measured scale, deployment, fault-isolation, or team-ownership needs justify it.

## Consequences

- No network calls between internal modules by default.
- Domain events may be persisted and published but should not imply microservice deployment.
- Database module ownership and tenant scoping must be explicit.
- Worker and API can share packages and repositories while using different process entrypoints.
