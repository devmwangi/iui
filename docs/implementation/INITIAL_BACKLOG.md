# IUI Initial Engineering Backlog

**Date:** 29 December 2026  
**Milestone:** Phase 0 (Validation Spikes) → Phase 1 & 2 (First End-to-End Vertical Slice)  
**Rule:** Execute in order. Do not start downstream implementation before its prerequisite contract or spike passes.

---

## Epic 0 — Workspace & Foundation Bootstrap

### `IUI-001` — Initialize minimal pnpm + Turborepo monorepo
- **Depends on:** None
- **Scope:** Root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json` (strict mode, ESM), `.nvmrc` (Node 26 LTS), ESLint/Prettier config, `.env.example`.
- **Acceptance criteria:**
  - `pnpm install`, `pnpm typecheck`, `pnpm lint` succeed from a clean checkout.
  - Zero empty placeholder packages created.
  - Exact dependency versions verified and recorded in lockfile.

### `IUI-002` — Local PostgreSQL 17/18 + `pgvector` v1.0 Docker Compose
- **Depends on:** `IUI-001`
- **Scope:** `infra/docker-compose.yml`, init SQL enabling `CREATE EXTENSION IF NOT EXISTS vector;`, restricted non-owner `iui_app` runtime DB role vs. owner migration role.
- **Acceptance criteria:**
  - Clean `docker compose up -d` starts Postgres cleanly with `pgvector` enabled.
  - Separate `DATABASE_MIGRATION_URL` and `DATABASE_URL` documented in `.env.example`.

---

## Epic 1 — Shared Contracts & Spikes

### `IUI-003` — Create `packages/contracts` (Zod 4 + `iui/1` event envelope)
- **Depends on:** `IUI-001`
- **Scope:** Tenant-scoped IDs, `iui/1` `IuiEventEnvelope` schema, initial event types (`run.*`, `message.*`, `tool.call.*`, `ui.surface.*`, `ui.action.*`), API request/response DTOs, error envelope, host context allowlist schema.
- **Acceptance criteria:**
  - Strict Zod 4 schemas export inferred TypeScript types.
  - Unit tests cover valid/invalid payloads, unknown versions, and oversized fields.

### `IUI-004` — Spike A: AI SDK + NestJS SSE + `assistant-ui` round-trip
- **Depends on:** `IUI-003`
- **Scope:** Thin proof verifying `integrations/ai-sdk` behind `ModelProvider` port streams deltas via NestJS Express SSE to `assistant-ui` through a custom runtime adapter.
- **Acceptance criteria:**
  - Streamed text, tool lifecycle, cancellation, and error events render cleanly.
  - Public API emits `iui/1` events; no `assistant-ui` or AI SDK types leak outside adapters.

### `IUI-005` — Spike B: A2UI vs. `json-render` renderer benchmark
- **Depends on:** `IUI-003`
- **Scope:** Implement the same two surfaces (e.g., interactive data table + selection/action form) in `@a2ui/react` and `json-render`. Score on streaming updates, Zod validation, custom catalog registration, accessibility, action round-trip, and maintenance risk.
- **Acceptance criteria:**
  - Written comparison & decision ADR added to `docs/decisions/` locking **one** primary renderer.
  - Neither candidate executes model-generated code.

---

## Epic 2 — Control Plane & Multi-Tenant Persistence

### `IUI-006` — Drizzle schema, migrations & PostgreSQL RLS policies
- **Depends on:** `IUI-002`, `IUI-003`
- **Scope:** Schema in `apps/api` for Slice 1 tables (Control Plane + Interaction Plane + Better Auth tables) using `pgTable.withRLS(...)` and `pgPolicy(...)`.
- **Acceptance criteria:**
  - Migrations apply cleanly on an empty database.
  - Integration test proves cross-tenant query denial using the restricted non-owner `iui_app` role.

### `IUI-007` — Better Auth integration & tenant context middleware
- **Depends on:** `IUI-006`
- **Scope:** Mount Better Auth (`organization` plugin) in `apps/api`; resolve verified user/org/membership into request-scoped transaction helper setting `SET LOCAL "app.current_tenant"`.
- **Acceptance criteria:**
  - Unauthenticated requests to private routes return `401`.
  - Membership/role checks enforce org boundaries (`403` on mismatch).

### `IUI-008` — Encrypted `ProviderConnection` & `ToolDefinition` registry
- **Depends on:** `IUI-007`
- **Scope:** Server-side envelope encryption (with `key_version`) for provider API keys; CRUD for typed `ToolDefinition` (Zod input/output JSON schema, `executor_ref`, `required_capability`, `timeout_ms`, `requires_approval`).
- **Acceptance criteria:**
  - API never returns plaintext secrets.
  - Unit tests verify encrypt/decrypt and key rotation compatibility.

### `IUI-009` — Projects, Origins, API Keys & Assistant Versioning/Publish
- **Depends on:** `IUI-008`
- **Scope:** Project CRUD, exact `ProjectOrigin` allowlist, hashed server-side `project_api_keys` (prefix + hash), `Assistant` + immutable `AssistantVersion` snapshot + `AssistantDeployment` publish endpoint.
- **Acceptance criteria:**
  - Publishing freezes config snapshot and generates a non-secret `embed_id`.
  - Editing draft never mutates an already-published version.

---

## Epic 3 — Interaction Plane Runtime & Experience

### `IUI-010` — Runtime Coordinator, Event Log & SSE Replay
- **Depends on:** `IUI-004`, `IUI-006`, `IUI-009`
- **Scope:** `POST /v1/conversations`, `POST /v1/conversations/:id/runs`, `GET /v1/runs/:runId/events` (SSE with `Last-Event-ID`), `POST /v1/runs/:runId/cancel`. Persist `RunEvent` rows with monotonic `(run_id, sequence)`.
- **Acceptance criteria:**
  - Reconnecting with `Last-Event-ID` replays missed events without duplicates.
  - Cancellation stops provider streaming via `AbortController` and emits `run.cancelled`.

### `IUI-011` — Authorized Tool Executor & Idempotent Receipts
- **Depends on:** `IUI-010`
- **Scope:** Implement one real safe demo tool registered in the server-side registry. Enforce tenant/project/assistant/principal/capability policy, Zod arg/result validation, timeout, and unique `(organisation_id, idempotency_key)` receipt persistence.
- **Acceptance criteria:**
  - Invalid args, missing capability, or unknown executor fail closed with audited error event.
  - Duplicate call with same idempotency key returns persisted receipt without re-executing.

### `IUI-012` — `packages/ui-catalog` + Surface Validation + Action Bridge
- **Depends on:** `IUI-005`, `IUI-011`
- **Scope:** Define 1–2 initial versioned catalog components (e.g., `OptionList` / `ConfirmationCard` + `DataTable`). Server-side validator enforces Zod schema, payload byte/depth limits, and URL allowlist. Endpoint `POST /v1/runs/:runId/surfaces/:surfaceId/actions`.
- **Acceptance criteria:**
  - Unknown component type or invalid props fail closed with safe fallback UI.
  - User action is authorized against active run/surface/session and returns typed result to runtime.

---

## Epic 4 — Dual Delivery Surfaces (SDK + Studio + Embed)

### `IUI-013` — `@iui/sdk-core` & `@iui/sdk-react` + `examples/react-embedded`
- **Depends on:** `IUI-012`
- **Scope:** Framework-neutral client (SSE + replay + actions) and React SDK wrapping `assistant-ui` + `ui-catalog` renderer. Standalone React example app consuming the published assistant.
- **Acceptance criteria:**
  - Developer embeds assistant with only session endpoint + deployment ID; zero secrets in client bundle.
  - Complete message → stream → tool → UI surface → action round-trip works.

### `IUI-014` — Embed Session Exchange & Sandboxed `<iframe>` Widget
- **Depends on:** `IUI-012`
- **Scope:** `POST /v1/embeds/session` (project API key auth, exact origin check, short-lived scoped JWT); lightweight script loader + sandboxed iframe + nonce-bound, Zod-validated `postMessage` bridge; `examples/embed-host`.
- **Acceptance criteria:**
  - Wrong origin, expired JWT, wrong audience, or revoked key is denied (`401`/`403`).
  - Same assistant works identically in iframe embed and `examples/react-embedded`.

### `IUI-015` — Studio MVP (`apps/studio`)
- **Depends on:** `IUI-009`, `IUI-014`
- **Scope:** Next.js 16 + shadcn/ui + AI Elements screens: auth/org switcher, create assistant, configure provider & tool, publish & copy embed snippet, test playground, conversation/run inspection.
- **Acceptance criteria:**
  - Non-developer admin can execute Steps 1–5 of the vertical slice without touching code.
  - Admin can inspect messages, tool receipts, errors, and trace IDs.

---

## Epic 5 — Verification & Release Gate

### `IUI-016` — E2E, Security & License CI Gates
- **Depends on:** `IUI-013`, `IUI-014`, `IUI-015`
- **Scope:** Playwright tests for both entry points (Studio iframe embed + React SDK), security regression suite (cross-tenant, invalid JWT, origin spoof, invalid tool/UI payloads), Pino redaction check, OpenTelemetry trace smoke test, automated CI license check.
- **Acceptance criteria:**
  - All MVP acceptance criteria in `docs/specs/MVP_ACCEPTANCE.md` verified with passing output.
  - Zero disallowed copyleft/source-available dependencies in lockfile.
