# Initial Domain Model

This is a starting point for discussion and migration design. Do not blindly convert every noun into a table before confirming workflows.

## Control plane entities

- `User` — authenticated human identity.
- `Organisation` — tenant and billing/governance boundary.
- `Membership` — user-to-organisation relationship with role/state.
- `Project` — isolation/configuration scope inside an organisation.
- `ProjectOrigin` — allowed web origins and embed environments.
- `Assistant` — stable identity for a deployable assistant.
- `AssistantVersion` — immutable/published configuration snapshot.
- `AssistantDeployment` — environment/channel binding to an assistant version.
- `ProviderConnection` — encrypted server-side provider credentials and capabilities.
- `ToolDefinition` — typed tool schema, executor reference, policy, and version.
- `KnowledgeSource` — uploaded file or connector source.

## Runtime entities

- `Conversation` — interaction thread scoped to project, assistant, and authenticated/anonymous principal.
- `Message` — user/assistant/system-facing message with typed parts.
- `Run` — one execution of an assistant turn.
- `RunEvent` — ordered, durable event record.
- `ToolCall` — invocation record with arguments/result references, status, idempotency key, and trace correlation.
- `ApprovalRequest` — pending authorization/human approval for a consequential operation.
- `UiSurface` — validated declarative UI description associated with a message/run.
- `UiAction` — user action event and validated result.
- `Attachment` — file reference and content metadata.
- `TraceReference` — trace/span correlation; avoid duplicating telemetry payloads into application tables.

## Knowledge entities

- `Document` — normalized source/document metadata and content hash.
- `DocumentVersion` — versioned ingestion snapshot.
- `DocumentChunk` — chunk text, ordering, token/character metadata, and source locator.
- `Embedding` — vector and embedding model metadata tied to a chunk/version.
- `IngestionJob` — idempotent job lifecycle and errors.

## Security requirements

- Every tenant-owned row must carry `organisation_id` and usually `project_id` where applicable.
- Use foreign keys/unique constraints for ownership paths.
- Do not assume a UUID is an authorization mechanism.
- Define deletion and retention behavior for conversations, uploaded files, embeddings, traces, and backups.
- Define whether anonymous sessions are allowed and how they map to rate limits and retention.
