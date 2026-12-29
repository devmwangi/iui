# IUI Implementation Blueprint

**Status:** Pre-Implementation Blueprint  
**Date:** 29 December 2026  
**Milestone Goal:** Prove one shared runtime powering both a Studio-managed embedded website assistant and a developer-integrated React SDK assistant.

---

## 1. Minimum Workspace Structure

Do **not** scaffold empty placeholder packages. Start with only the packages required for the first vertical slice:

```text
apps/
  api/                  # NestJS modular monolith (Express adapter)
  studio/               # Next.js 16 control-plane UI (shadcn/ui + AI Elements)
packages/
  contracts/            # Zod 4 schemas, iui/1 event envelope, API DTOs, error codes
  sdk-core/             # Framework-neutral client (session, SSE replay, actions)
  sdk-react/            # React SDK wrapping assistant-ui + UI catalog renderer
  ui-catalog/           # Versioned component Zod schemas & trusted React catalog
integrations/
  ai-sdk/               # Vercel AI SDK adapter implementing ModelProvider
  a2ui/                 # A2UI adapter (added during/after Spike B)
examples/
  react-embedded/       # Bare React consumer proving Build-with-IUI path
  embed-host/           # Minimal HTML host proving Studio iframe embed path
infra/
  docker-compose.yml    # PostgreSQL 17/18 + pgvector v1.0 (+ api/studio)
```

> [!IMPORTANT]
> Only create `integrations/a2ui/`, `packages/sdk-core/`, and `examples/embed-host/` when their corresponding task in the backlog starts. Keep `pnpm` workspaces + Turborepo + TypeScript strict mode (`ESM` throughout, Node.js 26 LTS).

---

## 2. First End-to-End Vertical Slice (12-Step Acceptance Flow)

The vertical slice succeeds when **all 12 steps** execute against the same backend runtime with real persistence and tests:

1. **Organisation creates an assistant in IUI Studio** — Better Auth login → org/project created → draft assistant created (`Assistant` + `AssistantVersion`).
2. **Configures an LLM provider** — API key stored encrypted server-side (`ProviderConnection`); never returned to client.
3. **Registers one authorized tool** — e.g., a safe, deterministic read/lookup or preview action (e.g. `lookup_order_status` or `create_support_draft`) with Zod input/output schemas, capability name, and timeout.
4. **Publishes the assistant** — Creates immutable `AssistantVersion` and binds `AssistantDeployment` to environment + allowed origins (`ProjectOrigin`).
5. **Generates embeddable deployment snippet** — Studio outputs the `<script>` loader snippet and public embed ID (not a secret).
6. **Visitor opens assistant and sends a message** — Host backend exchanges authenticated user/context for a short-lived scoped IUI session token (`POST /v1/embeds/session`); visitor submits message (`POST /v1/conversations/:id/runs`).
7. **Backend streams response** — API persists `Run` + `Message` + ordered `RunEvent` rows; streams text deltas over SSE with monotonic `sequence` and `Last-Event-ID` support.
8. **Assistant executes tool** — Runtime checks tenant/project/assistant/principal/capability policy, validates args, executes via trusted registry with idempotency key, validates result, persists `ToolCall` receipt, streams lifecycle events.
9. **Response renders interactive structured component** — Runtime validates declarative UI payload against `ui-catalog` schema & limits, persists `UiSurface`, streams `ui.surface.created`; client renders registered React component (e.g., `OptionList` or `ConfirmationCard` / `DataTable`).
10. **Visitor interacts with component** — Visitor clicks/submits in the rendered component; client posts typed payload to `POST /v1/runs/:runId/surfaces/:surfaceId/actions`.
11. **Action returns to runtime and is authorized** — Runtime validates session, active run/surface, Zod action schema, and capability policy; persists `UiAction`, executes authorized follow-up or resumes run, streams updated state.
12. **Same assistant integrated into developer React app via SDK** — `examples/react-embedded` uses `@iui/sdk-react` against the **exact same** `AssistantDeployment`, session endpoint, SSE stream, tool policy, and `ui-catalog` renderer.

---

## 3. Minimal Database Schema for Slice 1

Only create tables needed for Slice 1 (plus Better Auth tables):

- Better Auth managed: `user`, `session`, `account`, `verification`, `organization`, `member`
- Control plane:
  - `projects` (`id`, `organisation_id`, `name`, `slug`)
  - `project_origins` (`id`, `organisation_id`, `project_id`, `origin`, `environment`)
  - `project_api_keys` (`id`, `organisation_id`, `project_id`, `key_hash`, `key_prefix`, `scopes`, `revoked_at`)
  - `provider_connections` (`id`, `organisation_id`, `project_id`, `provider`, `encrypted_secret`, `key_version`)
  - `assistants` (`id`, `organisation_id`, `project_id`, `name`, `slug`)
  - `assistant_versions` (`id`, `organisation_id`, `project_id`, `assistant_id`, `version`, `instructions`, `provider_connection_id`, `model`, `tool_ids`, `appearance`, `immutable`)
  - `assistant_deployments` (`id`, `organisation_id`, `project_id`, `assistant_id`, `version_id`, `environment`, `embed_id`, `status`)
  - `tool_definitions` (`id`, `organisation_id`, `project_id`, `name`, `input_schema`, `output_schema`, `executor_ref`, `required_capability`, `requires_approval`, `timeout_ms`)
- Interaction plane:
  - `conversations` (`id`, `organisation_id`, `project_id`, `assistant_id`, `principal_id`, `metadata`, `created_at`)
  - `messages` (`id`, `organisation_id`, `project_id`, `conversation_id`, `role`, `parts`, `created_at`)
  - `runs` (`id`, `organisation_id`, `project_id`, `conversation_id`, `assistant_version_id`, `status`, `started_at`, `completed_at`, `trace_id`)
  - `run_events` (`id`, `organisation_id`, `project_id`, `conversation_id`, `run_id`, `sequence`, `protocol`, `type`, `payload`, `occurred_at`) — unique `(run_id, sequence)`
  - `tool_calls` (`id`, `organisation_id`, `project_id`, `run_id`, `tool_definition_id`, `idempotency_key`, `status`, `input`, `output`, `error`) — unique `(organisation_id, idempotency_key)`
  - `ui_surfaces` (`id`, `organisation_id`, `project_id`, `run_id`, `message_id`, `catalog_version`, `component_type`, `props`, `action_schema`)
  - `ui_actions` (`id`, `organisation_id`, `project_id`, `run_id`, `surface_id`, `action_name`, `payload`, `idempotency_key`, `status`, `result`)

> [!IMPORTANT]
> Every tenant-owned table includes `organisation_id` and `pgTable.withRLS(...)` policies checking `current_setting('app.current_tenant', true)`. Migrations must run with an owner role; API runtime traffic must connect with a restricted non-owner Postgres role.

---

## 4. Implementation Sequence & Task Dependencies

```mermaid
flowchart LR
  S0["Bootstrap Monorepo + PG17/pgvector"] --> S1["Contracts Package (Zod 4 + iui/1)"]
  S0 --> S2["DB Schema + RLS + Better Auth"]
  S1 --> S3["Spike A: AI SDK + SSE + assistant-ui"]
  S1 --> S4["Spike B: A2UI vs json-render"]
  S2 --> S5["Control Plane API (Orgs/Projects/Assistants/Tools)"]
  S3 --> S6["Runtime Core (Run + Tool Policy + Events)"]
  S5 --> S6
  S4 --> S7["UI Catalog + Surface Validation + Action Bridge"]
  S6 --> S7
  S7 --> S8["@iui/sdk-core + @iui/sdk-react + React Example"]
  S7 --> S9["Embed Session Exchange + iframe Widget"]
  S5 --> S10["Studio MVP (Create / Config / Publish / Inspect)"]
  S8 --> S11["E2E + Cross-Tenant Security Verification"]
  S9 --> S11
  S10 --> S11
```

### Parallelism Opportunities
- **Spike A** (streaming bridge) and **Spike B** (A2UI vs json-render) can run in parallel as soon as `packages/contracts` defines the initial envelope.
- **Studio UI** (`apps/studio`) can be built against the Control Plane OpenAPI/Zod contracts while **SDK/Embed** (`packages/sdk-react`, `examples/embed-host`) are built against the Interaction Plane contracts.

---

## 5. Minimum API Surface for Slice 1

| Method & Path | Auth | Purpose |
|---|---|---|
| `GET /health` | Public | Liveness & DB readiness check |
| `POST /v1/auth/*` | Better Auth | Sign-up, sign-in, session, org management |
| `POST /v1/projects`, `GET /v1/projects` | Org session | Manage projects & origins |
| `POST /v1/projects/:id/providers` | Org session | Store encrypted provider credential |
| `POST /v1/projects/:id/tools` | Org session | Register typed tool definition |
| `POST /v1/projects/:id/assistants` | Org session | Create assistant & draft version |
| `POST /v1/assistants/:id/publish` | Org session | Freeze immutable version & create deployment |
| `POST /v1/embeds/session` | Project API key (host backend) | Exchange authenticated user/context for short-lived embed JWT |
| `POST /v1/conversations` | Embed JWT or Org session | Start thread scoped to deployment |
| `POST /v1/conversations/:id/runs` | Embed JWT or Org session | Create run and kick off model execution |
| `GET /v1/runs/:runId/events` | Embed JWT or Org session | SSE stream with `Last-Event-ID` replay |
| `POST /v1/runs/:runId/cancel` | Embed JWT or Org session | Cancel active run |
| `POST /v1/runs/:runId/surfaces/:surfaceId/actions` | Embed JWT or Org session | Submit typed UI action back to runtime |

---

## 6. Key Verification Gates

- **Unit tests (Vitest):** Zod schemas, tool policy evaluator, encryption helper, SSE framing, UI catalog bounds.
- **Integration tests (Vitest + Test DB):** RLS cross-tenant isolation (querying tenant B while `app.current_tenant = A` returns 0 rows), event sequence ordering, duplicate idempotency key suppression.
- **Security tests:** Expired/wrong-audience/revoked embed JWT rejected; unapproved origin rejected; unknown UI component fails closed; invalid tool args rejected; no secret leaks in browser bundle or logs.
- **E2E tests (Playwright):** Full 12-step vertical slice for both Studio iframe embed and `examples/react-embedded`.
- **CI checks:** Format, lint, `tsc --noEmit`, unit/integration tests, license check, production build.
