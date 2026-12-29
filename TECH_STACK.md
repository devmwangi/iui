# Recommended Technology Stack

This is a default stack, not a license to install everything immediately. Validate compatibility and current versions at implementation time and keep each technology behind an interface where practical.

## Adopt for the first implementation

| Layer | Foundation | Decision |
|---|---|---|
| Language | TypeScript | Shared contracts across API, Studio, SDK, and adapters. Strict mode. |
| Monorepo | pnpm workspaces + Turborepo | Shared packages, task graph, caching. |
| API | NestJS | Modular monolith, dependency injection, guards, modules. Use a currently supported HTTP adapter and benchmark streaming behavior. |
| Studio | Next.js + React | Product dashboard and documentation surfaces. |
| UI primitives | shadcn/ui + Radix primitives + Tailwind | Copyable/owned component source; accessible building blocks. |
| Chat shell | assistant-ui | MIT React conversation primitives and runtime adapters; keep IUI runtime as the source of truth. |
| Model/tool streaming | Vercel AI SDK | Provider abstraction, tool schemas, structured output, streaming. Use direct provider packages where appropriate; do not require AI Gateway. |
| Database | PostgreSQL | Primary persistence for control plane and runtime. |
| ORM/migrations | Drizzle ORM + Drizzle Kit | Typed SQL-oriented access and migrations. Keep SQL visible for complex policy queries. |
| Validation | Zod 4 | External boundaries, tool schemas, API contracts, structured output. |
| Vector search | pgvector | Start with Postgres vector search; avoid another datastore until scale/quality requires it. |
| Auth | Better Auth | Evaluate its organization, session, 2FA, and SSO capabilities; verify the exact plugin/feature licensing before relying on enterprise features. |
| Events | SSE initially | Simpler web streaming; define replay/sequence semantics independently of transport. |
| Background work | BullMQ only when required | Document ingestion and long jobs; requires Redis-compatible storage or supported PostgreSQL mode. Use idempotent jobs. |
| Observability | OpenTelemetry + structured logs | Correlated traces, spans, metrics, and audit events. |
| Testing | Vitest + Playwright | Unit/integration and browser end-to-end tests. |
| Deployment | Docker Compose | Reproducible self-hosted installation. |

## UI and visualization foundations

| Need | Foundation | Guidance |
|---|---|---|
| Chat experience | assistant-ui | Adopt primitives/runtime adapter; customize styling and IUI message parts. |
| AI patterns in Studio | AI Elements in shadcn/ui | Use the current shadcn/ui implementation, not the old standalone Vercel package. |
| Tool result components | Tool UI (selective source adaptation) | MIT but archived Sep 26, 2026. Treat as a source reference; copy only useful components, preserve notices, write IUI tests, and maintain them. |
| Generative UI protocol | A2UI | Primary standards candidate; start with official React renderer/catalog and validate version compatibility. |
| Agent/frontend events | AG-UI | Adapter for interoperable event flow; not a replacement for IUI persistence/domain model. |
| Generative UI alternative | json-render | Benchmark against A2UI in a small spike; do not ship both renderers until the trade-off is clear. |
| Tables | TanStack Table | Headless state and logic; IUI owns presentation. |
| Charts | Recharts | MIT React charts; enforce data-size and rendering limits. |
| Component schemas | Zod | Validate all generated UI props and action payloads. |

## Knowledge/RAG foundations

- Use Postgres + pgvector initially.
- Define IUI-owned interfaces for source connectors, parsers, chunkers, embeddings, retrievers, and citation generation.
- For the first supported file types, prefer simple maintained parsers such as `unpdf` for PDF text and `mammoth` for DOCX, with Markdown/plain text/HTML support.
- Call model-provider embedding APIs through a provider adapter. Do not bind knowledge storage to one embedding vendor.
- Start with deterministic ingestion and basic hybrid retrieval evaluation before adopting an agentic RAG framework.
- **Do not adopt LlamaIndex.TS**: the official repository is deprecated/no longer maintained.
- Consider LangChain.js only for specific loaders/retrievers/integrations where it saves meaningful work; don't let its abstractions become the IUI domain model.

## Integration foundations

- MCP official TypeScript SDK v2 for MCP client/server integration; v2 targets the 2026-07-28 MCP spec. Do not copy older v1 examples without checking the migration guide.
- AG-UI SDK/protocol for compatible agent event streams.
- A2UI SDK for declarative UI messages and renderers.
- OpenAPI-described HTTP tools for simple host/API integrations.
- Keep a provider-neutral adapter interface so LangGraph, Mastra, external agents, or custom backends can be attached later.

## Adopt selectively / benchmark first

- **CopilotKit:** study its application context, frontend actions, generative UI, and AG-UI integrations. It overlaps with IUI's product surface; do not make it the core runtime dependency.
- **json-render:** run a focused comparison with A2UI for progressive rendering, validation, catalog customization, user actions, and maintenance cost.
- **LangGraph:** consider for durable, stateful, long-running workflows and human-in-the-loop execution. Avoid introducing it for the first simple chat/tool run.
- **Mastra:** evaluate as an agent-runtime adapter if its capabilities materially outperform the AI SDK-only baseline. Review its dual-license mapping; `ee/` areas are not the same license as the core.
- **Qdrant:** only add if measured Postgres/pgvector performance or retrieval needs justify a separate vector service.

## Do not adopt as a foundation

- Archived Tool UI as an upstream runtime dependency.
- Deprecated standalone Vercel AI Elements package; use the shadcn/ui version instead.
- Deprecated LlamaIndex.TS repository.
- Dify or Chatvia source as IUI core. Use them as competitor/product references only unless legal review approves the applicable license and intended distribution model.
- A custom UI protocol before proving A2UI/AG-UI interoperability gaps.
- A microservice architecture before evidence justifies it.

## Package ownership rules

1. Prefer installing maintained upstream packages for mature libraries.
2. Prefer shadcn-style copy-in source for UI components that need deep visual integration.
3. Vendor/fork only when required for a real patch or stable extension point.
4. Keep a provenance record for every copied file: upstream URL, commit/tag, file path, license, local changes.
5. Add license checks to CI before publishing SDK packages.
