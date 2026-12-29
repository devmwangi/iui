# Security Policy

IUI will process organisational data, conversation content, credentials, and actions. Security is a product requirement, not a post-MVP polish item.

## Reporting

Do not publish credentials, customer content, exploit details, or a live vulnerability in a public issue. The maintainers should establish a private security reporting address and disclosure process before public production launch.

## Required design controls

- Strict organisation/project isolation.
- Server-side identity and role checks for every private operation.
- Short-lived, audience-scoped embed sessions.
- Origin allowlists and a validated `postMessage` protocol.
- Server-side secret storage and encryption-key rotation.
- Tool allowlists, argument/result schemas, least-privilege credentials, timeouts, and audit records.
- Human approval policies for consequential actions.
- SSRF and file-upload protections for knowledge ingestion.
- Rate limits and spend controls for public sessions and model/tool calls.
- Safe rendering: no arbitrary generated code execution.
- Retention, deletion, export, and data-redaction controls.
- Cross-tenant authorization tests in CI.

## Threat-model prompts

For every new endpoint, tool, renderer component, or integration, ask: who can invoke it, under which identity, with what tenant scope, what secrets/data can it access, what side effects can it cause, how is it replayed, how is it audited, and how can it be abused at scale?
