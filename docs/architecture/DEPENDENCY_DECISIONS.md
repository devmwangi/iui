# IUI Dependency Decisions Register

**Date:** 29 December 2026  
**Policy:** Prefer maintained, permissively licensed upstream foundations. Never leak upstream provider/UI types into IUI domain contracts. Re-verify exact resolved versions and transitive licenses at install time.

---

## Decision Legend

- **Adopt:** Use directly as a core dependency or runtime service.
- **Wrap:** Install as a dependency, isolated strictly behind an IUI-owned adapter/port.
- **Adapt:** Copy selected source files into IUI ownership; preserve license/attribution in `THIRD_PARTY_AND_LICENSES.md`.
- **Integrate (Adapter):** Optional interoperability adapter added via explicit boundary (typically Phase 4).
- **Benchmark:** Spike and evaluate before committing; do not ship competing options together.
- **Defer:** Not needed for MVP; trigger condition documented.
- **Avoid:** Explicitly do not adopt (deprecated, archived, incompatible license, or wrong boundary).

---

## Master Dependency Table

| Candidate | Decision | Layer / Role | License | Upstream Repository / Docs | Notes & Trigger |
|---|---|---|---|---|---|
| **Node.js 26 LTS ("Lithium")** | **Adopt** | Runtime | MIT | https://nodejs.org/ | Active LTS since Oct 2026. Pin via `.nvmrc` / `engines`. |
| **pnpm + Turborepo** | **Adopt** | Monorepo tooling | MIT / MIT | https://pnpm.io/ · https://turbo.build/ | Start with minimal packages; no empty placeholders. |
| **TypeScript (strict, ESM)** | **Adopt** | Language | Apache-2.0 | https://github.com/microsoft/TypeScript | No `any`; validate `unknown` at boundaries. |
| **NestJS (v12 line, Express adapter)** | **Wrap** | API framework | MIT | https://github.com/nestjs/nest | Express default for frictionless SSE. Fastify adapter remains available if concurrency demands it. |
| **Next.js 16 (v16.5.x)** | **Adopt** | Studio web app | MIT | https://nextjs.org/docs | Active LTS with Turbopack. |
| **PostgreSQL 17 or 18** | **Adopt** | Primary datastore | PostgreSQL License | https://www.postgresql.org/about/licence/ | PG 15–19 required for `pgvector` v1.0.0. |
| **pgvector (v1.0.0)** | **Adopt** | Vector search extension | PostgreSQL License | https://github.com/pgvector/pgvector | Released Dec 2026; dropped PG 13–14. Enables single-DB RAG. |
| **Drizzle ORM + Drizzle Kit** | **Adopt** | ORM & migrations | Apache-2.0 | https://github.com/drizzle-team/drizzle-orm | Native `pgvector` + native RLS (`pgTable.withRLS`, `pgPolicy`). Pin `v0.45.x` unless `v1.0.0` GA. |
| **Better Auth** (+ `@better-auth/sso`) | **Wrap** | Auth, sessions, orgs, SSO | MIT | https://github.com/better-auth/better-auth | MIT includes SAML 2.0 / OIDC SSO self-hosted. Paid hosted tier is optional only. |
| **Zod 4** | **Adopt** | Runtime validation | MIT | https://github.com/colinhacks/zod | Compatible with current Vercel AI SDK (v6/v7). |
| **Vercel AI SDK (`ai`)** | **Wrap** | Model/tool streaming | Apache-2.0 | https://github.com/vercel/ai | Isolate in `integrations/ai-sdk`. Use direct provider packages; AI Gateway optional. |
| **assistant-ui** (`@assistant-ui/react`) | **Wrap** | React chat UI primitives | MIT | https://github.com/assistant-ui/assistant-ui | Isolate in `@iui/sdk-react`. IUI owns backend/event contract. |
| **shadcn/ui + AI Elements** | **Adapt** | Studio & catalog UI primitives | MIT | https://github.com/shadcn-ui/ui · https://ui.shadcn.com/docs/ai-elements | Copy-in source. Replaces deprecated standalone `vercel/ai-elements`. |
| **A2UI** (`@a2ui/react`) | **Benchmark → Adopt** | Declarative generative UI | Apache-2.0 | https://github.com/a2ui-project/a2ui | Primary standards candidate. Validate against `json-render` in Spike B. |
| **json-render** (`v0.23.x`) | **Benchmark** | Alternative generative UI | Apache-2.0 | https://github.com/vercel-labs/json-render | Spike B benchmark only. Do not ship both renderers in MVP. |
| **AG-UI 1.0** | **Integrate (Adapter)** | Agent/frontend event interop | MIT | https://github.com/ag-ui-protocol/ag-ui | Phase 4 boundary adapter. Internal `iui/1` log remains authoritative. |
| **MCP TypeScript SDK v2** | **Integrate (Adapter)** | External tools/resources | Apache-2.0 (legacy MIT) | https://github.com/modelcontextprotocol/typescript-sdk | Phase 4. Use split `@modelcontextprotocol/client` & `/server` (2026-07-28 spec). |
| **TanStack Table** | **Adopt** | Headless data tables | MIT | https://tanstack.com/table/latest/docs | Add when first table catalog component is built. |
| **Recharts** | **Adopt** | Bounded charts | MIT | https://recharts.github.io/en-US/guide/ | Add when first chart catalog component is built. |
| **Pino** | **Adopt** | Structured redacting logs | MIT | https://github.com/pinojs/pino | Configure redaction paths for keys, tokens, prompts. |
| **OpenTelemetry JS** | **Adopt** | Traces & metrics | Apache-2.0 | https://github.com/open-telemetry/opentelemetry-js | Instrument runtime, provider, tool, and DB boundaries. |
| **Vitest + Playwright** | **Adopt** | Testing | MIT / Apache-2.0 | https://vitest.dev/ · https://playwright.dev/ | Unit/integration/RLS + browser E2E. |
| **BullMQ** (core, PG backend) | **Defer** | Async ingestion jobs | MIT (Pro commercial) | https://github.com/taskforcesh/bullmq | Phase 3. Use built-in **PostgreSQL backend** first (no Redis needed). |
| **Valkey** | **Defer** | In-memory cache/queue | BSD-3-Clause | https://github.com/valkey-io/valkey | Preferred over Redis 8 if high-throughput queues or distributed rate limits require it. |
| **Lit** | **Defer** | Web Component embed | BSD-3-Clause | https://github.com/lit/lit | Post-MVP alternative to iframe; pairs with A2UI Lit renderer. |
| **unpdf** | **Defer** | PDF text parser | MIT | https://github.com/unjs/unpdf | Phase 3 knowledge ingestion. |
| **mammoth.js** | **Defer** | DOCX parser | BSD-2-Clause | https://github.com/mwilliamson/mammoth.js | Phase 3 knowledge ingestion. |
| **LangGraph.js** | **Defer** | Stateful workflow runtime | MIT | https://docs.langchain.com/oss/javascript/langgraph/overview | Future `AgentRuntime` adapter for complex multi-step workflows. |
| **Qdrant** | **Defer** | Dedicated vector DB | Apache-2.0 | https://qdrant.tech/documentation/ | Only if measured `pgvector` + `pgvectorscale` performance/scale falls short. |
| **pgvectorscale** | **Defer (Phase 3/4)** | StreamingDiskANN index extension | PostgreSQL License | https://github.com/timescale/pgvectorscale | Complements `pgvector` on PG 17/18 by cutting RAM cost at scale. Prefer over Qdrant before splitting out a separate vector DB. |
| **Azure-Samples/rag-postgres-openai-python** | **Reference only** | Hybrid search SQL pattern | MIT | https://github.com/Azure-Samples/rag-postgres-openai-python | Python sample tied to Azure OpenAI; do not adopt. Study Postgres `tsvector` + `pgvector` RRF fusion pattern for Phase 3. |
| **thesysdev/open-intelligent-ui** | **Adapt (selective reference)** | Interactive AI UI patterns & components | MIT | https://github.com/thesysdev/open-intelligent-ui | Formal root MIT `LICENSE` added via PR #45 (uses `@openuidev/intelligent-ui-library`). Safe for selective component/UX adaptation with attribution in `THIRD_PARTY_AND_LICENSES.md`. Do not adopt as IUI's core runtime. |
| **thesysdev/openui** | **Defer / Watch** | Streaming Generative UI engine (*OpenUI Lang*) | MIT | https://github.com/thesysdev/openui | Possible future `UiProtocolAdapter` alternative alongside locked A2UI (`ADR-0007`). |
| **RAGFlow** | **Defer (Optional Adapter)** | Deep document parsing / OCR / retrieval | Apache-2.0 | https://github.com/infiniflow/ragflow | Do **not** embed as core (16 GB+ RAM, ~7 infra services, duplicates control plane). Phase 3/4 optional `KnowledgeRetriever` adapter calling `POST /api/v1/retrieval` with tenant-enforced `dataset_ids`. |
| **Tool UI (`assistant-ui/tool-ui`)** | **Adapt (reference only)** | Tool-result UI patterns | MIT | https://github.com/assistant-ui/tool-ui | **Archived Sep 26, 2026.** Copy individual files only; preserve attribution; own maintenance. |
| **Mastra** | **Avoid (core) / Defer** | Agent framework | Dual: Apache-2.0 core / `ee/` Enterprise | https://github.com/mastra-ai/mastra | Only evaluate core Apache-2.0 as future adapter; never import `ee/`. |
| **CopilotKit** | **Avoid (as core)** | Frontend agent platform | MIT | https://github.com/CopilotKit/CopilotKit | Substantial product overlap. Study patterns; interoperate via AG-UI 1.0 instead. |
| **Redis 8** | **Avoid** | In-memory store | AGPLv3 / RSALv2 / SSPLv1 | https://redis.io/ | Network copyleft / source-available restrictions. Use **Valkey** instead. |
| **Standalone `vercel/ai-elements`** | **Avoid** | AI UI components | MIT | https://github.com/vercel/ai-elements | **Deprecated late Nov 2026.** Use shadcn/ui AI Elements. |
| **LlamaIndex.TS** | **Avoid** | RAG framework | MIT | https://github.com/run-llama/LlamaIndexTS | **Deprecated / unmaintained.** |
| **Dify / Chatvia** | **Avoid (source reuse)** | Competitor platforms | Modified Apache-2.0 / MIT+ | https://github.com/langgenius/dify · https://github.com/chatvia/chatvia | Multi-tenant SaaS & branding restrictions. Market research only. |
