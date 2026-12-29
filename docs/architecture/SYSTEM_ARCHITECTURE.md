# IUI System Architecture

**Status:** Validated Foundation Architecture (pre-implementation)  
**Date:** 29 December 2026  
**Style:** Modular Monolith with Explicit Ports and Adapters  
**Core Invariant:** One shared runtime powers both **Build with IUI** (SDKs/APIs) and **Build on IUI** (Studio/Cloud/Embeds).

---

## 1. Four Logical Planes

```text
+-------------------------------------------------------------------------+
|                           EXPERIENCE PLANE                              |
|  @iui/sdk-core (headless)  |  @iui/sdk-react (assistant-ui)            |
|  Script + sandboxed iframe |  Trusted UI Catalog + A2UI Renderer        |
|  Host Context & Action Bridge (validated postMessage / typed callbacks) |
+------------------------------------+------------------------------------+
                                     | HTTPS + SSE (iui/1 internal stream)
                                     | Short-lived scoped session token
+------------------------------------v------------------------------------+
|                          INTERACTION PLANE                              |
|  Run Coordinator  |  Context Assembler  |  Policy & Approval Engine     |
|  Tool Dispatcher  |  UI Surface Validator | Event Log & Replay (SSE)   |
+-----------------+----------------------------------+--------------------+
                  |                                  |
     +------------v------------+        +------------v------------+
     |      CONTROL PLANE      |        |    INTEGRATION PLANE    |
     | Organisations & Roles   |        | ModelProvider (AI SDK)  |
     | Projects & Origins      |        | AgentRuntime (future)   |
     | Assistants & Versions   |        | ToolExecutor (native,   |
     | Deployments & Embeds    |        |   OpenAPI/HTTP, MCP v2) |
     | Provider Connections    |        | KnowledgeRetriever      |
     | Tool Registry & Policies|        | UiProtocolAdapter       |
     | Knowledge Sources       |        |   (A2UI / AG-UI)        |
     | Usage, Audit & Traces   |        | ObjectStorage           |
     +------------+------------+        +-------------------------+
                  |
                  v
+-------------------------------------------------------------------------+
|                   DATA PLANE (PostgreSQL 17/18 + pgvector v1.0)         |
|  Drizzle ORM · Non-owner runtime role · RLS (app.current_tenant)        |
|  Optional Phase 3: BullMQ (PostgreSQL backend) -> later Valkey (BSD-3)  |
+-------------------------------------------------------------------------+
```

---

## 2. Plane Responsibilities

### 2.1 Control Plane
Manages configuration, tenancy, governance, and lifecycle. Does **not** execute agent loops.
- **Identity & Tenancy:** Users, organisations, memberships, roles (via Better Auth + IUI policy layer).
- **Projects & Security Boundaries:** Projects, environments, exact allowed web origins (`ProjectOrigin`), server-side API keys.
- **Assistants & Versioning:** `Assistant` identity, immutable `AssistantVersion` snapshots (instructions, model ref, tool allowlist, appearance), `AssistantDeployment` environment bindings.
- **Credentials & Registries:** Encrypted `ProviderConnection` records, typed `ToolDefinition` registry with schemas and approval rules, `KnowledgeSource` registry.
- **Observability:** Conversation inspection, audit logs, token/usage metering, trace references (OpenTelemetry).

### 2.2 Interaction Plane (The Runtime Core)
The technical center of IUI, independent of Studio and any specific frontend framework.
1. Resolves principal, organisation, project, and pinned `AssistantVersion` from verified server-side credentials or short-lived embed session token.
2. Filters host-supplied context against the assistant's explicit allowlist.
3. Assembles execution context (system instructions, conversation history, allowed context, optional retrieved chunks treated as untrusted data).
4. Invokes the `ModelProvider` adapter (Vercel AI SDK) and streams normalized `iui/1` events.
5. Intercepts tool requests: checks tenant/project/assistant/principal/capability policy, validates arguments against Zod schema, checks approval requirement, enforces timeouts and idempotency keys, executes via trusted registry, validates results, persists receipt.
6. Validates declarative UI surface payloads against the registered catalog schema and hard limits (bytes, nesting, item count).
7. Handles typed UI action returns from the client as untrusted input: validates surface/run/session ownership, schema, and authorization before continuing execution.
8. Persists messages, ordered `RunEvent` records, tool receipts, approvals, and surfaces in PostgreSQL.
9. Supports SSE reconnection/replay via monotonic `sequence` and `Last-Event-ID`.

### 2.3 Experience Plane
Thin clients consuming the exact same backend contracts.
- **`@iui/sdk-core`:** Framework-neutral TypeScript client for session exchange, run creation, SSE parsing, event deduplication, cancellation, reconnect, and typed UI action submission.
- **`@iui/sdk-react`:** React components and hooks built on `assistant-ui` primitives + IUI runtime adapter.
- **Website Embed:** Lightweight script loader mounting a sandboxed `<iframe>` widget communicating via a nonce-bound, origin-checked, Zod-validated `postMessage` bridge.
- **UI Catalog & Renderer:** Trusted, registered React components (styled from shadcn/ui + selective Tool UI references) rendering validated declarative UI descriptions (A2UI candidate). Zero arbitrary HTML/JS/JSX execution.

### 2.4 Integration Plane
All external protocols, providers, and frameworks live strictly behind IUI-owned ports:

| Port | Initial Implementation | Future / Interop Adapters |
|---|---|---|
| `ModelProvider` | Vercel AI SDK (`integrations/ai-sdk`) + 1 direct provider | Additional direct providers (Anthropic, OpenAI, Google, local) |
| `AgentRuntime` | Native single-turn/tool loop in `runtime` module | LangGraph, Mastra (core Apache-2.0 only), external HTTP agents |
| `ToolExecutor` | Typed native server-side tools & OpenAPI/HTTP | MCP TypeScript SDK v2 (`@modelcontextprotocol/client`) |
| `UiProtocolAdapter` | A2UI (`integrations/a2ui`) — pending Spike B | json-render (only if Spike B chooses it over A2UI) |
| `EventProtocolAdapter` | Internal `iui/1` over SSE | AG-UI 1.0 adapter for interoperable agent frontends |
| `KnowledgeRetriever` | PostgreSQL + `pgvector` v1.0 | Qdrant (only if measured scale/latency requires it) |
| `IdentityProvider` | Better Auth (MIT) + IUI policy | `@better-auth/sso` (SAML 2.0 / OIDC) |
| `ObjectStorage` | Local filesystem (dev/self-hosted) | S3-compatible object storage (signed server URLs) |

---

## 3. Modular Monolith Module Boundaries (`apps/api`)

No network calls between internal modules. Each module owns its service API, repository queries, and Zod DTOs.

- `identity` — Better Auth integration, user/org/membership resolution, role guards.
- `projects` — projects, environments, allowed origins, server API keys.
- `assistants` — assistant CRUD, immutable versions, publish/rollback bindings.
- `providers` — encrypted provider connections, key rotation, adapter resolution.
- `tools` — tool registry, schemas, capability policy, idempotent invocation, approvals.
- `conversations` — threads, messages, attachments, history queries.
- `runtime` — run coordinator, context assembly, streaming lifecycle, event persistence.
- `ui` — catalog validation, surface persistence, action validation and dispatch.
- `embeds` — embed config, session exchange endpoint, origin verification, token signing/revocation.
- `knowledge` — *(Phase 3)* source registry, ingestion jobs, chunking, embeddings, retrieval.
- `observability` — OpenTelemetry setup, Pino redacting logger, audit log writer, usage counters.

---

## 4. End-to-End Request & Data Flow

```text
Host App / Website Visitor
  1. Host backend authenticates user, calls POST /v1/embeds/session (server API key)
     -> IUI validates origin, project, assistantDeployment, mints short-lived JWT (scoped)
  2. Client opens Assistant UI (React SDK or sandboxed iframe) with session token
  3. Client sends POST /v1/conversations/:id/runs (message + allowlisted host context)
     -> IUI API verifies token, resolves tenant + pinned AssistantVersion
     -> Creates Run + Message + run.started event (inside tenant RLS transaction)
  4. Client streams GET /v1/runs/:runId/events (SSE, supports Last-Event-ID replay)
     -> ModelProvider streams deltas -> persisted as RunEvents -> forwarded over SSE
     -> Model requests tool -> Policy Engine checks capability + validates args
     -> ToolExecutor runs (timeout + idempotency key) -> ToolCall receipt persisted
     -> Tool emits structured data -> UI Validator checks catalog schema & limits
     -> UiSurface persisted -> ui.surface.created streamed to client
  5. Client renders trusted catalog component (e.g., DataTable / ActionForm)
  6. User triggers component action -> POST /v1/runs/:runId/surfaces/:surfaceId/actions
     -> IUI validates token, active run/surface, action schema, capability policy
     -> UiAction persisted -> runtime resumes turn or completes action -> SSE streams result
```

---

## 5. Ownership Matrix (Reuse / Wrap / Adapt / Write / Defer)

| Action | Components |
|---|---|
| **Reuse directly** | PostgreSQL 17/18, `pgvector` v1.0, Drizzle ORM, Zod 4, Pino, OpenTelemetry JS, Vitest, Playwright, Docker Compose, TanStack Table, Recharts |
| **Wrap behind adapters** | NestJS HTTP layer, Vercel AI SDK, `assistant-ui`, Better Auth, A2UI (`@a2ui/react`), AG-UI 1.0, MCP SDK v2 |
| **Adapt (copy-in source)** | shadcn/ui primitives & AI Elements patterns, selected MIT components from archived `assistant-ui/tool-ui` (with full attribution) |
| **Write natively (IUI core value)** | Multi-tenant domain model & RLS policies, `AssistantVersion` & deployment lifecycle, `iui/1` durable event envelope & replay, server-side tool authorization & approval policy, short-lived embed session exchange & `postMessage` bridge, catalog schema/limits validator, Studio UX, public SDK API surface |
| **Defer** | Redis/Valkey (use BullMQ PG backend first), microservices split, visual workflow canvas, marketplace, voice/video, native mobile SDKs, Lit Web Component wrapper, Qdrant, LangGraph/Mastra adapters, standalone `ai-elements` / LlamaIndex.TS |

---

## 6. Protocol Strategy

IUI does **not** invent a competing public wire protocol:
- **UI descriptions:** Adopt **A2UI** (validated via Spike B) behind `UiProtocolAdapter`.
- **Agent-to-frontend interop:** Expose **AG-UI 1.0** via adapter (Phase 4) without leaking AG-UI types into domain services.
- **External tools:** Consume **MCP v2** (2026-07-28 spec) via adapter (Phase 4) alongside simple typed HTTP/OpenAPI tools.
- **Internal durable events (`iui/1`):** Retained solely for IUI's durable Postgres event log (`eventId`, `organisationId`, `projectId`, `conversationId`, `runId`, `sequence`, `type`, `occurredAt`, `payload`, `traceId`). SSE is the MVP transport; the persisted log is transport-agnostic.

---

## 7. Deployment Model

- **Self-hosted (Canonical MVP):** Docker Compose with `postgres` (PG 17/18 + `pgvector` v1.0), `api` (NestJS), `studio` (Next.js 16), and optional `worker` (Phase 3 BullMQ PG backend). Zero external IUI Cloud dependency.
- **Hosted Cloud:** Same container artifacts behind managed ingress, TLS, S3-compatible object storage, managed Postgres backups, rate limiting, and usage metering.
