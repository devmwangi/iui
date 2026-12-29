# IUI Roadmap

## Phase 0 — Foundation validation

- Confirm current versions, compatibility, and licensing for the chosen foundations.
- Create a minimal monorepo and local Docker Compose environment.
- Spike assistant-ui + AI SDK + IUI API stream.
- Spike A2UI React renderer and custom catalog.
- Benchmark A2UI against json-render for the same two UI surfaces.
- Define tenant, assistant, conversation, run, tool, and UI surface schemas.
- Produce ADRs for any changed recommendation.

**Exit:** a technical decision record and a thin demo proving streamed text, tool lifecycle, structured UI, and a user action.

## Phase 1 — Runtime vertical slice

- Organisation/project/assistant model.
- One model provider adapter.
- Conversation and run persistence.
- SSE stream with event IDs and reconnect/replay strategy.
- One safe tool and authorization policy.
- One structured UI component and action round-trip.
- React SDK using assistant-ui primitives or adapter.

**Exit:** developer can embed an assistant from a React app without Studio.

## Phase 2 — Studio and public embed

- Basic organisation/project dashboard.
- Assistant setup/configuration/versioning.
- Embed publishing and allowed origins.
- Short-lived session exchange endpoint.
- Website widget shell and safe host messaging bridge.
- Conversation inspection and basic execution traces.

**Exit:** organisation can create and deploy the same assistant without writing a chat frontend.

## Phase 3 — Knowledge and deployment

- File uploads and ingestion jobs.
- PDF, DOCX, Markdown, TXT, and HTML support (subject to parser verification).
- Postgres + pgvector retrieval, citations, and retrieval evaluation.
- Docker Compose self-hosted deployment and migration/backup guide.
- Rate limits, quotas, audit records, retention/deletion controls.

**Exit:** a self-hosted knowledge-backed assistant with a secure embed.

## Phase 4 — Interoperability and enterprise

- MCP client integration and selected server support.
- AG-UI adapter and A2UI conformance coverage.
- Additional model providers and external agent runtime adapters.
- SSO, granular RBAC, advanced approval policies, audit exports.
- Optional hosted metering, billing, team administration, backups, and managed upgrades.

## Explicitly out of MVP

Workflow canvas, agent marketplace, voice/video, native mobile SDKs, autonomous multi-agent planning, arbitrary code-generated UI, all possible providers, and a bespoke generative UI language.
