# 03 — Runtime and Event Contracts

## Keep these concerns separate

- A **conversation** is the durable interaction thread.
- A **run** is one attempt to respond to a user turn.
- A **message** is user/assistant-visible content with typed parts.
- A **tool call** is a server-side operation with arguments, result, policy decision, and idempotency semantics.
- A **UI surface** is validated declarative content tied to a message/run.
- A **UI action** is a typed user interaction returned to the runtime.

Do not store everything as one giant assistant message JSON blob.

## Event contract requirements

Every persisted event should have:

- Stable event ID.
- Organisation/project scope.
- Conversation/run scope.
- Monotonic sequence number within the run.
- Schema version.
- Event type and validated payload.
- Timestamp and trace correlation.
- Idempotency/replay behavior where relevant.

Transport is replaceable. SSE is the MVP transport; a persisted event log is not.

## Event lifecycle examples

- `run.started`
- `message.started`, `message.delta`, `message.completed`
- `tool.call.started`, `tool.call.progress`, `tool.call.completed`, `tool.call.failed`
- `approval.requested`, `approval.resolved`
- `ui.surface.created`, `ui.surface.updated`
- `ui.action.requested`, `ui.action.completed`, `ui.action.rejected`
- `run.completed`, `run.failed`, `run.cancelled`

These are illustrative internal names, not a promise to copy AG-UI names one-to-one. Use adapters for external protocol translation.

## Failure/reconnect requirements

- Client can resume from last acknowledged sequence/event ID.
- Duplicate events are safely ignored.
- Tool calls are not silently rerun after reconnect.
- Cancellation is explicit and reaches model/tool adapters when possible.
- If a tool side effect has an uncertain outcome, surface an indeterminate state and reconcile rather than blindly retry.
- Schema/version incompatibility produces a safe, observable failure rather than rendering unknown data.
