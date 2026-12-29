# ADR-0006: Prefer Maintained Foundations Over Reimplementation

- Status: Accepted
- Date: 2026-12-29

## Context

IUI needs substantial capabilities across chat UX, streaming/model integration, UI rendering, auth, storage, telemetry, and knowledge retrieval. Reimplementing mature libraries would consume time without differentiating the product.

## Decision

Adopt maintained upstream libraries for commodity capabilities; copy-in source only where deep customization is required; fork only when needed; wrap provider/agent/protocol dependencies behind interfaces. Maintain a provenance and license register.

## Consequences

- Verify maintenance status and license at exact version before installation.
- Do not use archived/deprecated packages as critical runtime dependencies.
- Do not use competitor platform source code as a shortcut without license review.
- IUI's proprietary value (if any) remains in its product contracts, runtime/policy integration, and developer experience—not in rewriting common libraries.
