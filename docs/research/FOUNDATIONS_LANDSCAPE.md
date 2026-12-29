# IUI Foundations Landscape

**Research date:** 29 December 2026  
**Purpose:** identify existing code, protocols, and infrastructure that IUI should adopt, adapt, or benchmark instead of rebuilding.

This is a curated implementation shortlist, not a claim that every dependency is mandatory. Check package versions, peer dependencies, licenses, and repository activity again before adding anything to the lockfile.

## 1. Strong adoption candidates

### assistant-ui — conversation interface

- Project: https://github.com/assistant-ui/assistant-ui
- Docs: https://www.assistant-ui.com/docs
- License: MIT (per its official pricing/docs page and repository).
- What it provides: composable React chat primitives, thread/composer/message parts, runtime abstractions, attachments/history/feedback adapters, and integrations for AI SDK, LangGraph, AG-UI and custom backends.
- IUI decision: **adopt for the first React chat experience**. Use its primitives and runtime adapter, then layer IUI message parts and styling on top. The IUI runtime remains authoritative for threads, runs, tools, policy, and persistence.
- Why: its separation between UI primitives and runtime is close to the architecture IUI needs. It explicitly supports custom backends.
- Caution: it is React-centric. Keep the public IUI protocol/client contracts framework-neutral and do not make assistant-ui message types the public IUI wire format.

### Vercel AI SDK — model, structured output, tools, streaming

- Project: https://github.com/vercel/ai
- Docs: https://ai-sdk.dev/docs
- License: Apache-2.0.
- What it provides: unified APIs for text/structured generation, tool calling, and streaming across providers; AI SDK UI helpers for multiple frontend frameworks.
- IUI decision: **adopt behind a model/tool adapter** for the MVP. Use direct provider packages where possible; the SDK can run without Vercel hosting or AI Gateway.
- Why: saves the team from writing low-level provider integrations and stream parsing for every model vendor.
- Caution: do not expose provider keys to the browser. Keep provider-specific messages and tool-call types inside adapters.

### shadcn/ui + AI Elements — Studio interface foundation

- Main UI: https://ui.shadcn.com/
- AI Elements: https://ui.shadcn.com/docs/ai-elements
- Repository: https://github.com/shadcn-ui/ui
- License: MIT for shadcn/ui.
- What it provides: copy-in components, accessibility primitives, form/layout building blocks, and now AI-specific UI patterns inside the shadcn/ui documentation/ecosystem.
- IUI decision: **adopt** for Studio and as the base for IUI-owned renderable components. Treat copied code as code in our repository and keep a theme/design-system boundary.
- Important 2026 change: Vercel's standalone `ai-elements` project announced deprecation at the end of November 2026 and points new projects to the shadcn/ui implementation. Do not start from the old standalone package.

### A2UI — declarative generative UI

- Project: https://github.com/a2ui-project/a2ui
- Docs: https://a2ui.org/
- Renderers: https://a2ui.org/renderers/
- License: Apache-2.0.
- What it provides: a streaming protocol and SDK layers (core, agent, renderer) for representing updateable, catalog-driven agent UIs. Official renderers target React, Lit, Angular, Flutter and additional platforms.
- IUI decision: **primary generative UI standards candidate**. Start with the official React renderer and custom component catalog; pin the supported version and write conformance tests.
- Why: its model is declarative and native-renderer based, reducing the temptation to run model-generated code. It can support IUI's React SDK and future Web Component path.
- Caution: still validate the exact catalog semantics, update behavior, event bridge, and supported version in a small spike before declaring it a stable IUI public contract.

### AG-UI — agent/application event interoperability

- Project: https://github.com/ag-ui-protocol/ag-ui
- Docs: https://docs.ag-ui.com/
- License: MIT.
- What it provides: an event-based, bidirectional protocol for agent-to-frontend interactions, including messages, tool calls, state, activity, and custom events.
- IUI decision: **support through an adapter**. Keep internal persistence/event schemas as IUI-owned contracts and translate at the boundary.
- Relationship to A2UI: AG-UI carries agent/frontend interaction events; A2UI describes the UI surfaces/widgets. They address different layers and can work together.

### MCP TypeScript SDK — external tool interoperability

- Project: https://github.com/modelcontextprotocol/typescript-sdk
- Spec/docs: https://modelcontextprotocol.org/
- License: verify the exact package/version before use.
- What it provides: official TypeScript client/server SDKs for Model Context Protocol.
- Current line: the repository's main documentation describes SDK v2 against the 2026-07-28 MCP specification; v1.x remains on a separate branch with security/bug-fix maintenance noted by the project.
- IUI decision: **adopt as an integration adapter after the first vertical slice**. Do not build IUI's primary tool system exclusively around MCP; also support typed HTTP/OpenAPI tools.
- Security: follow OAuth 2.1 and current MCP authorization/security guidance. Never pass a token through to a downstream resource server without validating audience and scope.

### PostgreSQL + pgvector — persistence and retrieval

- PostgreSQL license: https://www.postgresql.org/about/licence/
- pgvector: https://github.com/pgvector/pgvector
- pgvector docs: https://github.com/pgvector/pgvector#readme
- Licenses: PostgreSQL License / PostgreSQL License respectively.
- What it provides: relational persistence plus vector similarity search and approximate indexing in the same database.
- IUI decision: **adopt for the MVP**. One database lowers operational complexity for hosted and self-hosted installs. Introduce a dedicated vector service only after benchmarking demonstrates need.

### Drizzle ORM — typed PostgreSQL access

- Project/docs: https://orm.drizzle.team/
- License: Apache-2.0.
- IUI decision: **adopt** for schema and migrations. Use explicit SQL for security-sensitive queries/row-level policies and review generated migrations.

### Better Auth — identity and organisation management

- Project: https://github.com/better-auth/better-auth
- Docs: https://better-auth.com/docs/introduction
- SSO: https://better-auth.com/docs/plugins/sso
- License: MIT.
- What it provides: TypeScript authentication, sessions, organisations/access control, two-factor, and SSO plugin capabilities.
- IUI decision: **evaluate/adopt for auth primitives**, while IUI owns product-specific tenant authorization and capability policies.
- Caution: verify which advanced/self-service SSO features need Better Auth Infrastructure or separate commercial services. Do not promise enterprise features based only on the core library.

### Zod — runtime validation

- Project/docs: https://zod.dev/
- IUI decision: **adopt** for API payloads, tool input/output, model structured output, UI component schemas, and event envelopes. Validate at every trust boundary.

### TanStack Table + Recharts — data UI

- Table: https://tanstack.com/table/latest/docs
- Charts: https://recharts.github.io/en-US/guide/
- Licenses: MIT.
- IUI decision: **adopt as renderer building blocks**. TanStack is headless; Recharts provides React charts. IUI controls catalog schemas and visual design.

### OpenTelemetry — traces and metrics

- Project: https://github.com/open-telemetry/opentelemetry-js
- License: Apache-2.0.
- IUI decision: **adopt early**, especially for runtime, provider, tool, and ingestion spans. Redact prompts, credentials, and sensitive payloads by default.

## 2. Candidates to benchmark or integrate later

### json-render

- Project: https://github.com/vercel-labs/json-render
- Docs: https://json-render.dev/
- What it provides: catalog-constrained JSON UI generation, progressive rendering, and renderers for multiple frontend frameworks. It deliberately does not call a model; it consumes a spec generated by an external AI SDK.
- IUI decision: **benchmark against A2UI, do not initially ship both**. Compare streaming updates, data binding, validation, actions, custom catalog support, framework support, accessibility, and long-term protocol portability. Verify exact license and React/Zod peer requirements at adoption.

### CopilotKit

- Project: https://github.com/CopilotKit/CopilotKit
- Docs: https://docs.copilotkit.ai/
- Main repository license: MIT.
- What it provides: frontend agent integrations, shared state, frontend actions, generative UI, human-in-the-loop, and AG-UI ecosystem leadership.
- IUI decision: **benchmark and interoperate, do not embed it as the central IUI platform dependency**. The feature overlap is substantial; using it as the product core would make IUI a wrapper around a close competitor. Study the patterns and support AG-UI protocol compatibility.

### LangGraph

- Docs: https://docs.langchain.com/oss/javascript/langgraph/overview
- What it provides: stateful graph orchestration, persistence/checkpointing, streaming, durable execution, and human-in-the-loop pauses.
- IUI decision: **future agent-runtime adapter** for complex workflows. It is not necessary for the simplest assistant + tool + UI vertical slice. Keep the runtime contract open to it.

### Mastra

- Project: https://github.com/mastra-ai/mastra
- Docs: https://mastra.ai/docs
- License: dual model; most core code is Apache-2.0, while directories named `ee/` use the Mastra Enterprise License.
- IUI decision: **evaluate as a future adapter**, not a default dependency. Review file-level license mapping before copying or importing enterprise-area code.

### Qdrant

- Project/docs: https://qdrant.tech/documentation/
- IUI decision: optional future vector database if pgvector doesn't meet measured latency, scale, hybrid search, or operational needs.

## 3. Reference-only competitor products

| Product | Why study it | Reuse decision |
|---|---|---|
| Chatbase | Baseline knowledge chatbot builder, hosted assistant and embed model | Competitive reference only. |
| Dify | Studio/workflow/knowledge/runtime product surface | Do not copy into IUI core without legal review: published license has additional multi-tenant and branding conditions. |
| Chatvia | Self-hosted knowledge assistant, widget, integrations, and deployment | Product benchmark only: published license adds attribution and SaaS-related terms beyond MIT. |
| ChatterMate | Open-source support chatbot, knowledge, handoff, integrations | Competitive benchmark; review exact repo license before any reuse. |
| MaxKB | Self-hosted knowledge assistant and workflow product | Competitive benchmark; no source reuse assumed. |

## 4. Important stale/archived projects

### Tool UI

- Repository: https://github.com/assistant-ui/tool-ui
- License: MIT.
- Archived by owner: **September 26, 2026**; repository is read-only.
- What it provides: copy/paste React components for tool outputs, including question flows, option lists, citations, maps, charts, tables, progress, approvals, media, and code artifacts. Components use Zod schemas and shadcn-style installation.
- IUI decision: **use as a component/source reference only**. Select a few useful components, copy only the files needed, preserve license/copyright notices, re-theme, add IUI tests, and own maintenance. Do not rely on the archived repo as a live runtime dependency.

### Standalone Vercel AI Elements

- Previous project: https://github.com/vercel/ai-elements
- Official current guidance: https://ui.shadcn.com/docs/ai-elements
- Status: announced deprecation at the end of November 2026; new work should use the shadcn/ui AI Elements implementation.
- IUI decision: use current shadcn/ui AI Elements patterns, not the standalone package.

### LlamaIndex.TS

- Repository: https://github.com/run-llama/LlamaIndexTS
- Status: repository explicitly marked deprecated and no longer maintained.
- IUI decision: do not adopt. Use smaller maintained parsers and IUI-owned retrieval interfaces; evaluate the Python LlamaIndex ecosystem only if a concrete ingestion need justifies a separate service.

## 5. Recommended adoption sequence

1. `pnpm` + Turborepo + TypeScript strict workspace.
2. NestJS API + PostgreSQL + Drizzle + Better Auth + Zod.
3. Vercel AI SDK direct provider adapter and one streaming route.
4. assistant-ui React thread using a custom IUI transport/runtime adapter.
5. A2UI React renderer + one custom catalog entry; run the json-render comparison spike before finalizing the long-term rendering decision.
6. AG-UI and MCP adapters after internal event/tool contracts work.
7. pgvector + basic file ingestion; add BullMQ when asynchronous ingestion needs it.
8. OpenTelemetry traces and Docker Compose self-hosting.

## 6. Research method and limitations

This landscape prioritizes official project repositories and documentation. It does not constitute a full security audit, dependency audit, trademark search, or legal opinion. A project's top-level license is not sufficient for every subdirectory, plugin, package, hosted feature, or asset. Check exact versions and subpackage licensing before shipping.
