# IUI Architecture

## Architectural principle

Build a **modular monolith with explicit ports and adapters**. The runtime is the product's technical centre. Studio, the embed, and SDKs are clients of the same contracts. Split deployables only after operational evidence supports it.

## Logical planes

```text
                     IUI STUDIO / CLOUD
          organisations · assistants · config · analytics
                              |
                              v
                        CONTROL PLANE
      identity · tenant policy · assistant versions · deployments
                              |
                              v
                         IUI RUNTIME
 sessions · context · agent adapter · model adapter · tools
 policy · approvals · events · persistence · tracing
                              |
                 +------------+------------+
                 |                         |
                 v                         v
          IUI EXPERIENCE              INTEGRATIONS
     React SDK · headless SDK       LLM providers
     website embed · renderer       agent frameworks
     host component catalog         MCP servers
     host action/context bridge     app APIs · knowledge
                 |                         |
                 +------------+------------+
                              v
                       TRUSTED UI CATALOG
                 A2UI-compatible descriptions
                 schema validation + native renderers
                 registered components + safe actions
```

## Runtime responsibilities

1. Resolve session, assistant version, project, organisation, and verified identity.
2. Resolve host-supplied context through an explicit allowlisted capability contract.
3. Construct a policy-filtered execution context for the model/agent adapter.
4. Stream text, tool lifecycle, state, and UI events.
5. Authorize every tool invocation before execution.
6. Validate tool arguments and results against registered schemas.
7. Validate generated UI descriptions against a catalog and component limits.
8. Persist messages, run events, approvals, tool receipts, and action results.
9. Resume/replay a run after transport reconnect where supported.
10. Emit structured traces and audit records.

## Ports and adapters

Domain services should depend on interfaces such as:

- `ModelProvider` — generate/stream responses and structured output.
- `AgentRuntime` — execute an external or native agent run.
- `ToolExecutor` — execute an authorized capability.
- `KnowledgeRetriever` — retrieve relevant, tenant-scoped context.
- `ConversationRepository` / `RunRepository` — persistence.
- `EventPublisher` — ordered event delivery and replay.
- `UiProtocolAdapter` — translate supported UI protocol formats to/from internal surface records.
- `IdentityProvider` — authenticated principal and membership resolution.
- `ObjectStorage` — upload/download through signed server-controlled URLs.

No provider's proprietary request/response objects should escape its adapter.

## Protocol strategy

- **AG-UI**: use as an interoperability option for bidirectional agent/frontend events. Keep an internal event envelope for durable IUI history and product semantics.
- **A2UI**: use as the primary standards-based representation for declarative, incremental, catalog-driven UI surfaces. Pin a supported protocol version and conformance-test the renderer.
- **MCP**: use for discovering/invoking external tools and resources through a dedicated adapter. Treat MCP authorization and tool metadata as untrusted until validated.
- **IUI internal events**: preserve run IDs, conversation IDs, tenant/project scope, monotonically increasing sequence numbers, event schema version, idempotency keys, timestamps, and trace correlation.

Do not create a new external standard unless a documented gap remains after integration spikes.

## Interaction event envelope (internal proposal)

```ts
export type IuiEventEnvelope<TType extends string, TPayload> = {
  protocol: 'iui/1';
  eventId: string;
  organisationId: string;
  projectId: string;
  conversationId: string;
  runId: string;
  sequence: number;
  type: TType;
  occurredAt: string;
  payload: TPayload;
  traceId?: string;
};
```

Initial event types should cover message lifecycle, tool lifecycle, approval lifecycle, UI surface creation/update, UI action requests/results, run lifecycle, and recoverable errors. Avoid adding speculative event types before an implementation needs them.

## Initial module boundaries

- `identity` — user, organisation, membership, roles, sessions.
- `projects` — projects, origins/domains, API credentials and environments.
- `assistants` — assistant configuration, versions, deployment state.
- `conversations` — threads, messages, attachments, run history.
- `runtime` — run coordinator, context assembly, execution lifecycle.
- `providers` — model adapters and provider secrets.
- `tools` — registry, schemas, authorization, invocation, approval.
- `knowledge` — source registry, ingestion jobs, chunks, embeddings, retrieval.
- `ui` — protocol adapters, catalog, schema validation, actions.
- `embeds` — publishable embed configurations, session exchange, origin checks.
- `observability` — traces, audit events, metrics, usage.

## Deployment model

**MVP:** one API application, one worker process, one Studio application, PostgreSQL, and optional Redis/Valkey only when needed for background queue workloads. Docker Compose is the canonical self-hosted path.

**Hosted:** same application artifacts, tenant-isolated configuration, managed storage, managed backups, rate limits, billing/usage metering, and operational controls.

## Security boundaries

- A public embed identifier is not a secret or an authorization grant.
- The host application's backend exchanges its authenticated user/context for a short-lived scoped IUI session token.
- Verify origin/domain allowlists, token audience, expiry, and project/assistant scope.
- Do not trust user IDs, organisation IDs, permissions, or tool names supplied by a browser.
- Validate `postMessage` origin, message schema, nonce, and allowed message types.
- Use separate secrets for encryption/signing; rotate them and document key recovery.
- Enforce tenant scope in every repository query and test cross-tenant denial.
- Protect URL/document ingestion against SSRF, private IP ranges, redirects, oversized responses, and malicious files.
- Rate-limit public session creation, messages, uploads, tool execution, and model spend.

## Data lifecycle

Persist configuration and execution records separately. Store raw uploaded files in object storage; store extracted text, metadata, chunk records, and embeddings in scoped tables. Define retention, export, deletion, and redaction before production. Never assume model-provider retention settings are equivalent to IUI retention controls.
