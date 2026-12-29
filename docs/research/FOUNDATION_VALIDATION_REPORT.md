# IUI Foundation Validation Report

**Date:** 29 December 2026  
**Author:** Principal Software Architect / Technical Due-Diligence Lead  
**Project:** IUI — Intelligent UI Platform (initiated by Dev Mwangi, sponsored by TerraSept Solutions)  
**Scope:** Independent verification of proposed upstream foundations, runtime platforms, protocols, licenses, maintenance status, and self-hosting suitability.

> [!NOTE]
> This report verifies the claims in [`FOUNDATIONS_LANDSCAPE.md`](./FOUNDATIONS_LANDSCAPE.md) and [`TECH_STACK.md`](../../TECH_STACK.md) against current upstream repositories, releases, and documentation as of December 2026. It is an engineering due-diligence record, not formal legal advice. Final release artifacts must still run automated license scanning against the exact resolved lockfile.

---

## 1. Repository State Inspection

The current repository (`iui-foundation-pack/`) is a **pure foundation and specification pack** containing 39 files (10 root docs, 3 `.agents/rules/`, 6 `.agents/skills/`, 6 ADRs, 2 research docs, 2 spec docs, and 10 guides).

- **Existing application code:** None (no `package.json`, `pnpm-workspace.yaml`, `apps/`, `packages/`, or `infra/`).
- **Inconsistencies / gaps identified:**
  1. `TECH_STACK.md` lists Redis/BullMQ as "only when required" with Redis-compatible storage or PostgreSQL mode, but does not call out **Redis 8's AGPLv3/RSALv2/SSPLv1 tri-license** versus **Valkey's BSD-3-Clause** license.
  2. `TECH_STACK.md` does not pin a **Node.js LTS** or **Next.js** target version.
  3. `THIRD_PARTY_AND_LICENSES.md` asks to verify licenses for **MCP TypeScript SDK**, **json-render**, **BullMQ**, and **Better Auth SSO** — all four are now verified below.
  4. `pgvector` reached **v1.0.0** in December 2026 and dropped PostgreSQL 13–14 support; Docker Compose and docs must target **PostgreSQL 17 or 18**.
  5. `PACK_MANIFEST.json` reports `"file_count": 38` (excluding itself), which accurately matches the pre-existing 38 docs.

---

## 2. Foundation-by-Foundation Evaluation

Each candidate is evaluated on: (1) problem solved, (2) maintenance status, (3) release & compatibility, (4) license & commercial implications, (5) production/self-hosting suitability, (6) adoption decision, and (7) responsibilities that remain native to IUI.

### 2.1 `assistant-ui`
- **Problem solved:** Composable React chat primitives (threads, composers, message parts, attachments, history/feedback adapters) with pluggable runtime adapters.
- **Maintenance:** Actively maintained (`assistant-ui/assistant-ui`).
- **Release & compatibility:** `@assistant-ui/react` and `@assistant-ui/ai-sdk` are actively published on npm. Supports custom backends via external/runtime adapters without requiring assistant-ui Cloud.
- **License & commercial:** **MIT**. Permissive for commercial, SaaS, and self-hosted use.
- **Production / self-hosting:** Ready. Fully client-side; no hosted service dependency for core primitives.
- **Decision:** **Wrap** (adopt as React SDK UI primitive layer behind IUI's runtime adapter).
- **IUI-native responsibility:** Thread/run persistence, event envelope (`iui/1`), authorization, tool execution, tenant scope, and framework-neutral public wire contract. Never expose assistant-ui message types as IUI's public API.

### 2.2 Vercel AI SDK (`ai`)
- **Problem solved:** Unified TypeScript API for LLM provider calls, streaming (`streamText`), structured output, and tool-calling schemas.
- **Maintenance:** Actively maintained (`vercel/ai`).
- **Release & compatibility:** Current major line (v6/v7) natively supports **both Zod 3 and Zod 4** (peer range `^3.25.76 || ^4.1.8` or newer), resolving the legacy Zod 4 incompatibility of v4/early v5. Runs with direct provider packages without requiring Vercel hosting or AI Gateway.
- **License & commercial:** **Apache-2.0**. Permissive; preserve copyright/NOTICE attributions.
- **Production / self-hosting:** Ready. Zero lock-in to Vercel infrastructure when using direct provider adapters (`@ai-sdk/openai`, `@ai-sdk/anthropic`, etc.).
- **Decision:** **Wrap** (isolate strictly inside `integrations/ai-sdk` behind IUI's `ModelProvider` port).
- **IUI-native responsibility:** Provider credential encryption/rotation, tenant spend limits, tool authorization/approval policy, idempotency, retry semantics, and normalized run events.

### 2.3 shadcn/ui + AI Elements
- **Problem solved:** Accessible, copy-in React component primitives (Radix + Tailwind) and AI UI patterns (prompt input, message layout, reasoning/tool panels).
- **Maintenance:** Actively maintained (`shadcn-ui/ui`). Note: **Vercel's standalone `vercel/ai-elements` repository and CLI were officially deprecated at the end of November 2026**; AI Elements now lives directly in shadcn/ui docs/patterns.
- **Release & compatibility:** Copy-in source targeting React + Tailwind CSS.
- **License & commercial:** **MIT**. Copied files become IUI-owned source; preserve notices.
- **Production / self-hosting:** Ready.
- **Decision:** **Adapt** (copy-in selected primitives into Studio and IUI UI catalog; **avoid** standalone `vercel/ai-elements`).
- **IUI-native responsibility:** IUI design tokens, accessibility verification, catalog schema registration, and action bridge wiring.

### 2.4 A2UI (`a2ui-project/a2ui`)
- **Problem solved:** Open, declarative, streaming, catalog-driven generative UI protocol with native renderers (React, Lit, Angular, Flutter).
- **Maintenance:** Actively maintained (`a2ui-project/a2ui`, `a2ui.org`).
- **Release & compatibility:** `@a2ui/react` is published on npm and actively developed alongside A2UI Core and catalog schemas. Ecosystem contributions are active.
- **License & commercial:** **Apache-2.0**. Permissive.
- **Production / self-hosting:** Ready for spike and controlled MVP adoption; pin exact protocol/package version.
- **Decision:** **Adopt (via adapter, pending Spike B)** as the primary declarative UI representation.
- **IUI-native responsibility:** Strict Zod validation of props and actions, payload size/depth/item-count limits, capability/permission checks on UI actions, and fail-closed rendering of unknown component types/versions.

### 2.5 json-render (`vercel-labs/json-render`)
- **Problem solved:** Catalog-constrained JSON UI generation and progressive rendering across frameworks without executing model-generated code.
- **Maintenance:** Actively maintained, pre-1.0 (`v0.23.x`).
- **Release & compatibility:** Rapid iteration across core, React, server, and TUI packages.
- **License & commercial:** **Apache-2.0** (previously unverified in `THIRD_PARTY_AND_LICENSES.md` — now confirmed).
- **Production / self-hosting:** Pre-1.0 API churn risk; viable as a benchmark alternative to A2UI.
- **Decision:** **Benchmark only (Spike B)** against A2UI on the same two UI surfaces. Do **not** ship both renderers in MVP.
- **IUI-native responsibility:** Same catalog/validation/action contract regardless of chosen renderer.

### 2.6 AG-UI (`ag-ui-protocol/ag-ui`)
- **Problem solved:** Bidirectional, event-based protocol between agent backends and frontends (messages, tool calls, state, custom events).
- **Maintenance:** Actively maintained (`ag-ui-protocol/ag-ui`).
- **Release & compatibility:** **AG-UI 1.0** stable specification with versioned contracts is released.
- **License & commercial:** **MIT**. Permissive.
- **Production / self-hosting:** Ready.
- **Decision:** **Integrate via adapter** (Phase 4 interoperability or thin boundary mapping; do not replace IUI's internal durable event envelope).
- **IUI-native responsibility:** `iui/1` durable event log with monotonic sequence numbers, tenant/project scoping, replay cursoring, audit correlation, and authorization state.

### 2.7 MCP TypeScript SDK (`modelcontextprotocol/typescript-sdk`)
- **Problem solved:** Standardized discovery and invocation of external tools and resources.
- **Maintenance:** Actively maintained.
- **Release & compatibility:** **v2** is the stable line implementing the **2026-07-28 MCP specification**. The old monolithic `@modelcontextprotocol/sdk` package is retired in favor of split packages: `@modelcontextprotocol/server`, `@modelcontextprotocol/client`, and thin framework adapters (Express, Fastify, Hono, Node HTTP).
- **License & commercial:** **Apache-2.0** (with some legacy contributions under MIT; docs under CC-BY-4.0). Permissive for commercial use.
- **Production / self-hosting:** Ready; follow OAuth 2.1 and 2026-07-28 MCP authorization security considerations.
- **Decision:** **Integrate via adapter (Phase 4 / post-MVP vertical slice)**. Do not make MCP the sole tool definition mechanism; also support typed HTTP/OpenAPI and native server-side tools in MVP.
- **IUI-native responsibility:** Treat MCP server metadata and tool descriptions as untrusted; enforce tenant/assistant allowlists, audience-scoped tokens, timeouts, and approval policies.

### 2.8 NestJS (`nestjs/nest`)
- **Problem solved:** Modular monolith backend framework with DI, modules, guards, interceptors, and structured lifecycle hooks.
- **Maintenance:** Actively maintained (`nestjs/nest`, v12 line).
- **Release & compatibility:** Supports both Express (`@nestjs/platform-express`) and Fastify (`@nestjs/platform-fastify`) HTTP adapters.
  - **Express:** Frictionless Node `ServerResponse` SSE streaming and widest middleware compatibility.
  - **Fastify:** Higher concurrency throughput and lower per-connection memory, but custom streaming/SSE requires care with `reply.raw` and lifecycle hooks.
- **License & commercial:** **MIT**. Permissive.
- **Production / self-hosting:** Production-proven.
- **Decision:** **Adopt** for `apps/api`. Default to **Express adapter** for MVP SSE simplicity and middleware compatibility (benchmark Fastify only when concurrent SSE connection count justifies switching — NestJS preserves the adapter boundary).
- **IUI-native responsibility:** Clean module boundaries, tenant-scoped guards, SSE replay headers (`Last-Event-ID`), and domain services free of NestJS HTTP objects where practical.

### 2.9 PostgreSQL & `pgvector`
- **Problem solved:** Primary relational persistence, transactional consistency, row-level security (RLS), and vector similarity search in one datastore.
- **Maintenance:** Actively maintained.
- **Release & compatibility:** **`pgvector` v1.0.0** released **December 2026**; supports **PostgreSQL 15 through 19** (drops PG 13–14). Target **PostgreSQL 17 or 18** in Docker Compose and production.
- **License & commercial:** **PostgreSQL License** for both (permissive, BSD/MIT-like).
- **Production / self-hosting:** Gold standard for self-hosting and managed SaaS.
- **Decision:** **Adopt** as the single primary datastore for control plane, runtime state, durable events, and initial vector retrieval.
- **IUI-native responsibility:** Tenant isolation via mandatory service scoping **plus PostgreSQL RLS**, explicit retention/deletion cascades, backups/restore testing, and embedding metadata tagging (model/version/dimensions).

### 2.10 Drizzle ORM (`drizzle-team/drizzle-orm`)
- **Problem solved:** Lightweight, SQL-transparent, type-safe PostgreSQL query builder and schema migration tool (`drizzle-kit`).
- **Maintenance:** Actively maintained (`v0.45.x` stable; `v1.0.0-rc` pre-releases in progress).
- **Release & compatibility:** Native first-class support for **`pgvector` column types** (`vector`, `halfvec`, `sparsevec`, `bit`), HNSW/IVFFlat indexes, distance helpers, and **native PostgreSQL RLS** (`pgTable.withRLS()`, `pgPolicy()`, `pgRole()`). Note: `CREATE EXTENSION IF NOT EXISTS vector;` must run before table migrations.
- **License & commercial:** **Apache-2.0**. Permissive.
- **Production / self-hosting:** Ready. Pin a stable `0.45.x` release or evaluate `1.0.0` once GA before upgrading.
- **Decision:** **Adopt**.
- **IUI-native responsibility:** Always connect runtime traffic via a **non-superuser, non-table-owner Postgres role** so RLS is enforced; wrap tenant queries in transactions with `SET LOCAL "app.current_tenant" = ...`.

### 2.11 Better Auth (`better-auth/better-auth`)
- **Problem solved:** TypeScript authentication, session management, organisation/membership primitives, 2FA, and enterprise SSO.
- **Maintenance:** Actively maintained.
- **Release & compatibility:** Works directly with Drizzle + PostgreSQL.
- **License & commercial:** **MIT** for the core library **and** plugins including `@better-auth/sso` (SAML 2.0 + OIDC, assertion replay protection, SP/IdP-initiated sign-in, org provisioning) — **no per-connection license fees when self-hosted**. Paid *Better Auth Infrastructure* ($20/mo Pro tier) is strictly optional for hosted dashboard/managed security add-ons.
- **Production / self-hosting:** Ready for self-hosting and SaaS.
- **Decision:** **Adopt** for authentication, sessions, and baseline organisation membership.
- **IUI-native responsibility:** Project-level isolation, assistant ownership/RBAC, short-lived scoped embed session token issuance/verification, tool capability policy, and approval workflows.

### 2.12 Zod (`colinhacks/zod`)
- **Problem solved:** Runtime schema validation and static TypeScript type inference across all boundaries.
- **Maintenance:** Actively maintained (**Zod 4**, `v4.x`).
- **Release & compatibility:** Compatible with current Vercel AI SDK (v6/v7), TypeScript strict mode, and JSON Schema export.
- **License & commercial:** **MIT**. Permissive.
- **Production / self-hosting:** Ready.
- **Decision:** **Adopt** across `packages/contracts`, API boundaries, tool args/results, UI catalog schemas, and `iui/1` event envelopes.
- **IUI-native responsibility:** Authoring versioned schemas and strict bounds (string lengths, array sizes, nesting depth, payload byte limits).

### 2.13 Redis 8 vs. Valkey & BullMQ
- **Problem solved:** In-memory cache/rate-limiting store and background job queue for document ingestion / long-running tasks.
- **Maintenance:** All actively maintained.
- **License & commercial (CRITICAL FINDING):**
  - **Redis 8:** Tri-licensed under **AGPLv3 / RSALv2 / SSPLv1**. AGPLv3 carries network-copyleft risk if modified and offered over a network; RSALv2/SSPLv1 restrict managed/competitive offerings. **Avoid Redis 8 as a bundled default.**
  - **Valkey** (Linux Foundation): **BSD-3-Clause** permissive open-source drop-in replacement for Redis.
  - **BullMQ:** Core is **MIT** (BullMQ Pro is commercial, optional). **Major 2026 capability:** BullMQ now supports a **pluggable PostgreSQL backend** (PG 13+ via `pg`) using the same `Queue`/`Worker`/`QueueEvents`/`FlowProducer` API, in addition to Redis/Valkey (including Valkey GLIDE).
- **Decision:**
  - **Defer** Redis/Valkey completely for MVP.
  - When background jobs are introduced (Phase 3 knowledge ingestion), start with **BullMQ on PostgreSQL backend** to preserve the single-database self-hosted footprint.
  - If high-throughput queueing, distributed rate limiting, or cross-node pub/sub later requires an in-memory store, adopt **Valkey (BSD-3-Clause)** — not Redis 8.

### 2.14 Embedding & Web Component Approaches
- **Options evaluated:**
  1. **React SDK (`@iui/sdk-react`)** — Built on `assistant-ui` primitives + IUI runtime adapter. Best developer experience for React host apps with typed context and host actions.
  2. **Script loader + sandboxed `<iframe>` widget** — Best universal website embed for MVP. Provides strong CSS isolation, JS runtime isolation, CSP compatibility, and independent widget upgrades. Secured via strict `postMessage` contract (origin allowlist, nonce, schema validation).
  3. **Web Components (Lit, `lit/lit`, BSD-3-Clause)** — Standards-based custom element using Shadow DOM. Light runtime; aligns with A2UI's official **Lit renderer**.
  4. **Headless SDK (`@iui/sdk-core`)** — Framework-neutral TypeScript client for SSE stream consumption, reconnection, session exchange, and action dispatch.
- **Decision:**
  - **MVP:** Build `@iui/sdk-core` (minimal), `@iui/sdk-react` (wrapping `assistant-ui`), and the **script + sandboxed `<iframe>` widget**.
  - **Defer:** Custom Web Component wrapper (revisit post-MVP using **Lit + A2UI Lit renderer** if customers need non-iframe, non-React native DOM embedding).

---

## 3. Stale, Archived, or Caution-Flagged Projects

| Project | Status (Dec 2026) | License | Verdict |
|---|---|---|---|
| **Tool UI** (`assistant-ui/tool-ui`) | **Archived Sep 26, 2026** (read-only) | MIT | **Adapt selectively** — copy individual component files only, preserve notices, own maintenance. Never add as a live runtime dependency. |
| **Standalone `vercel/ai-elements`** | **Deprecated late Nov 2026** | MIT | **Avoid** — use shadcn/ui AI Elements patterns instead. |
| **LlamaIndex.TS** (`run-llama/LlamaIndexTS`) | **Deprecated / unmaintained** | MIT | **Avoid** — use `unpdf` / `mammoth.js` + IUI-owned retrieval pipeline. |
| **Dify** (`langgenius/dify`) | Active | Modified Apache-2.0 (multi-tenant SaaS & branding restrictions) | **Avoid as code base** — competitor benchmark only. |
| **Chatvia** (`chatvia/chatvia`) | Active | MIT + SaaS/attribution terms | **Avoid as code base** — competitor benchmark only. |
| **Mastra** (`mastra-ai/mastra`) | Active | Dual: Apache-2.0 core; `ee/` is Mastra Enterprise License | **Defer** — evaluate only as a future `AgentRuntime` adapter; never import `ee/`. |
| **CopilotKit** (`CopilotKit/CopilotKit`) | Active | MIT core | **Avoid as core runtime** — high overlap; interoperate via AG-UI 1.0 instead. |

---

## 4. Missing Foundations Identified

Adding these targeted, permissively licensed foundations will materially reduce implementation effort without lock-in:

1. **PostgreSQL Row-Level Security (RLS) via Drizzle `pgTable.withRLS()` / `pgPolicy()`** — Already supported natively by Drizzle; enforces tenant isolation as defense-in-depth at the database layer.
2. **Pino (`pino`, MIT)** — Fast, low-overhead structured JSON logging with built-in redaction paths (critical to keep prompts, keys, and tokens out of logs).
3. **Document parsers for Phase 3:**
   - **`unpdf`** (`unjs/unpdf`, **MIT**) for PDF text extraction.
   - **`mammoth.js`** (`mwilliamson/mammoth.js`, **BSD-2-Clause**) for DOCX extraction.
4. **OpenTelemetry JS** (`open-telemetry/opentelemetry-js`, **Apache-2.0**) — Distributed traces across API → model adapter → tool executor → database.
5. **Node.js 26 LTS ("Lithium") & Next.js 16 (`v16.5.x`)** — Pin Active LTS versions explicitly in repo config (`.nvmrc` / `engines`) rather than leaving runtime versions implicit.
6. **Automated license checker in CI** (e.g., `license-checker` or `pnpm licenses list`) — Enforces `THIRD_PARTY_AND_LICENSES.md` policy before any SDK package release.

---

## 5. Unresolved Items Requiring Spike Validation

1. **A2UI vs. json-render (Spike B):** Both are Apache-2.0. Spike B must compare streaming updates, Zod validation, custom catalog registration, accessibility, and user-action round-trips before locking the long-term generative UI standard.
2. **Exact pinned package versions at bootstrap:** Exact minor/patch versions of `@assistant-ui/react`, `@assistant-ui/ai-sdk`, `@a2ui/react`, `ai`, `nestjs`, `drizzle-orm`, and `better-auth` must be verified and locked when running the initial `pnpm install` (this validation phase intentionally did not install dependencies).
3. **Drizzle `v0.45.x` vs. `v1.0.0` GA:** Confirm whether Drizzle `v1.0.0` has reached GA by bootstrap time; otherwise pin `v0.45.x`.
