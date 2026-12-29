# 08 — Testing and Production Readiness

## Test pyramid

- **Unit:** policy evaluation, schemas, state transitions, provider adapters, chunking, serialization.
- **Integration:** database repositories, migrations, model mock/provider test, tool adapters, event persistence/replay.
- **Contract:** A2UI/AG-UI/MCP adapter conformance and public SDK API compatibility.
- **End-to-end:** Studio creates assistant → embed/SDK sends prompt → tool runs → UI appears → action round-trips.
- **Security:** cross-tenant tests, invalid token, origin spoof, SSRF cases, malicious uploads, oversized UI props, tool permission denial, replay/idempotency.

## Golden tests

Maintain representative fixtures for:

- Simple text stream.
- Tool call with valid and invalid arguments.
- Tool timeout and uncertain side effect.
- UI surface create/update.
- User action round-trip.
- Reconnect after each event type.
- Tenant isolation and origin enforcement.
- Provider error and rate-limit handling.

## Operational readiness

- Structured logs with run/conversation/trace correlation IDs.
- OpenTelemetry spans for provider, retrieval, tool, UI, and database boundaries.
- Redaction defaults for prompts, user input, tool credentials, and retrieved content.
- Health/readiness endpoints.
- Database migration and rollback policy.
- Backups and restore exercise.
- Retention/export/deletion behavior.
- Rate limits and per-tenant model/tool usage controls.
- Dependency/license and vulnerability scanning in CI.
