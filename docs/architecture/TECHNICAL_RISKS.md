# IUI Technical, Security & Licensing Risks

**Date:** 29 December 2026  
**Scope:** Architectural, security, licensing, maintenance, and operational risks across the IUI foundation and MVP vertical slice.

---

## 1. Security & Multi-Tenancy Risks

| ID | Risk | Severity | Mitigation Strategy |
|---|---|---|---|
| **SEC-01** | **Cross-tenant data leak** via missing `WHERE organisation_id = ?` or forged client tenant ID | **Critical** | Never accept tenant IDs from public client bodies; derive scope from verified session/token. Enforce defense-in-depth with **PostgreSQL RLS** (`pgTable.withRLS` + `SET LOCAL app.current_tenant`) under a non-owner runtime DB role. Add CI cross-tenant denial tests. |
| **SEC-02** | **PostgreSQL RLS bypass** if API connects as superuser or table owner | **Critical** | Separate migration DB credentials (owner) from runtime DB credentials (restricted app role with `NOBYPASSRLS`). Assert non-superuser role on API startup in production. |
| **SEC-03** | **Exposure of LLM API keys or tool secrets** to browser bundles, responses, or logs | **Critical** | Encrypt provider/tool credentials server-side (envelope encryption with `key_version` rotation). Never return raw secrets from API endpoints. Configure Pino redaction paths and OpenTelemetry attribute filters to strip keys, tokens, and prompts by default. |
| **SEC-04** | **Embed session abuse** (replay, forged origin, privilege escalation, long-lived token leak) | **High** | Treat public `embed_id` as an identifier only. Require host-backend exchange via project API key (`POST /v1/embeds/session`). Issue short-lived JWTs (e.g. 5–15 min TTL) scoped to `organisation_id`, `project_id`, `assistant_deployment_id`, `origin`, `principal_id`, and allowed `capabilities`. Enforce exact `ProjectOrigin` allowlist and rate limits. |
| **SEC-05** | **Unsafe `postMessage` bridge** between host page and embed iframe | **High** | Validate `event.origin` against exact configured origins (never `*`), bind messages with a session nonce, validate payload schema with Zod, restrict allowed message types (`ready`, `resize`, `context.update`, `action.result`, `close`), and reject arbitrary URLs or HTML. |
| **SEC-06** | **Arbitrary code execution via generated UI** (XSS, injected JS/JSX, unsafe URLs) | **Critical** | Zero `eval`, `Function`, `dangerouslySetInnerHTML`, or dynamic imports. Render only trusted catalog components matched by explicit `component_type` + `catalog_version`. Validate props with Zod, enforce payload byte/depth/length limits, and allowlist `https:`/`mailto:` URL schemes. Fail closed on unknown types. |
| **SEC-07** | **Unauthorized tool execution or duplicate side effects** | **High** | Resolve executors strictly from server-side registry (never model-supplied URLs/code). Check tenant/project/assistant/principal/capability policy before every invocation. Enforce Zod validation on args & results, timeouts, idempotency keys (`UNIQUE (organisation_id, idempotency_key)`), and human approval policy (`ApprovalRequest`) for consequential actions. |
| **SEC-08** | **Prompt injection via host context, tool outputs, or retrieved docs** | **High** | Treat all retrieved text, tool outputs, and model outputs as untrusted data. Enforce policy checks deterministically in code, not in system prompts. Never grant the model implicit capabilities based on retrieved instructions. |
| **SEC-09** | **SSRF / malicious file uploads** in knowledge ingestion (Phase 3) | **High** | Validate magic bytes/MIME, cap file sizes, scan uploads, block private/link-local/metadata IP ranges, revalidate DNS after resolution, disable unsafe redirects, and enforce request timeouts. |
| **SEC-10** | **Data retention & deletion drift** across DB, object storage, embeddings, and traces | **Medium** | Tag all records with `organisation_id` / `project_id` / `conversation_id`. Avoid writing raw prompts/payloads into telemetry. Define cascading deletion jobs covering messages, events, files, chunks, and embeddings before GA. |

---

## 2. Licensing & Commercial Risks

| ID | Risk | Severity | Mitigation Strategy |
|---|---|---|---|
| **LIC-01** | **Redis 8 licensing change** (AGPLv3 / RSALv2 / SSPLv1) creating copyleft or SaaS compliance issues | **High** | **Do not bundle Redis 8.** Defer in-memory stores via BullMQ's PostgreSQL backend in MVP. When an in-memory store is required later, adopt **Valkey (BSD-3-Clause)**. |
| **LIC-02** | **Accidental adoption of Mastra `ee/`** (Enterprise License) or competitor code (**Dify / Chatvia**) | **High** | Treat Dify and Chatvia as market research only. If Mastra is ever evaluated as an optional adapter, restrict imports strictly to Apache-2.0 core packages and block `ee/` paths in CI. |
| **LIC-03** | **Archived/unmaintained source risk** (`assistant-ui/tool-ui` archived Sep 26, 2026) | **Medium** | Never install as an upstream runtime dependency. Copy only needed MIT files, retain copyright headers, record provenance in `THIRD_PARTY_AND_LICENSES.md`, and write IUI tests. |
| **LIC-04** | **Transitive dependency license drift** (copyleft or source-available sub-dependencies) | **Medium** | Add automated license inventory check in CI (`pnpm licenses list` or equivalent) failing builds on disallowed licenses (AGPL/GPL/SSPL/BSL/Commons Clause) before publishing SDKs. |
| **LIC-05** | **Apache-2.0 NOTICE preservation** (AI SDK, A2UI, Drizzle, OpenTelemetry, MCP SDK v2) | **Low** | Preserve upstream `LICENSE` and `NOTICE` files in distributed artifacts and maintain `THIRD_PARTY_AND_LICENSES.md`. |

---

## 3. Architectural & Maintenance Risks

| ID | Risk | Severity | Mitigation Strategy |
|---|---|---|---|
| **ARC-01** | **Pre-1.0 churn in generative UI protocols** (`A2UI` ecosystem & `json-render` v0.23.x) | **Medium** | Isolate behind `UiProtocolAdapter` and pin exact versions. Run Spike B before committing publicly. Add contract conformance tests so renderer upgrades stay localized. |
| **ARC-02** | **Framework lock-in to `assistant-ui` or Vercel AI SDK** | **Medium** | Keep `iui/1` event envelope and `packages/contracts` free of upstream types. `assistant-ui` wraps only `@iui/sdk-react`; Vercel AI SDK lives strictly in `integrations/ai-sdk`. |
| **ARC-03** | **SSE streaming edge cases** (proxy buffering, reconnects, dropped events, memory pressure) | **Medium** | Set `X-Accel-Buffering: no`, `Cache-Control: no-cache`, send periodic heartbeats, persist `RunEvent` rows before acknowledging completion, support `Last-Event-ID` replay, and benchmark Express vs. Fastify adapter only if concurrency limits appear. |
| **ARC-04** | **Drizzle `v0.45.x` vs `v1.0.0` migration transition** | **Low** | Pin a single verified minor line at bootstrap. Keep migrations SQL-readable and tested against clean PostgreSQL 17/18 containers in CI. |
| **ARC-05** | **Over-scaffolding / premature complexity** (empty packages, microservices, extra datastores) | **Medium** | Strictly enforce modular monolith (`apps/api` + `apps/studio` + required packages only). Add Redis/Valkey, Qdrant, MCP, and AG-UI only when justified by milestone gates. |
| **ARC-06** | **Provider rate limits / hanging tool calls** | **Medium** | Apply per-tenant rate limits, explicit `AbortController` timeouts on model and tool calls, bounded retry with backoff only on idempotent reads, and explicit `indeterminate` state when a side-effecting tool times out. |

---

## 4. Operational Risks

| ID | Risk | Severity | Mitigation Strategy |
|---|---|---|---|
| **OPS-01** | **Self-hosted Docker Compose friction** (`pgvector` extension init, DB migrations, secret generation) | **Medium** | Target PostgreSQL 17/18 with `pgvector` v1.0.0 image; run `CREATE EXTENSION IF NOT EXISTS vector;` in bootstrap migration; provide `.env.example` and fail-fast env validation schema on API boot. |
| **OPS-02** | **Unbounded LLM spend from public embeds** | **High** | Enforce per-session, per-project, and per-origin rate limits plus max tokens/turns per run. Expose usage counters in Studio. |
| **OPS-03** | **Encryption key loss or rotation outage** | **Medium** | Store `key_version` alongside encrypted provider credentials; support dual-key decryption during rotation and document backup/recovery for self-hosted operators. |
