# MVP Acceptance Criteria — One Shared Runtime, Two Entry Points

## Scenario A: Studio-managed website assistant

1. An owner creates an organisation and project.
2. The owner creates an assistant with a name, system instruction, and model provider.
3. The owner registers one server-side tool with a validated input/output schema and least-privilege credentials.
4. The owner configures permitted website origins and publishes the assistant.
5. The host backend exchanges its authenticated user/session for a short-lived scoped IUI session token.
6. The website widget opens without exposing permanent secrets.
7. A visitor sends a message; the response streams and is persisted.
8. The assistant requests the registered tool; IUI authorizes, executes, records, and streams its lifecycle.
9. The assistant returns a validated UI surface (initially one component type) with an action.
10. The user takes the action; IUI validates it, associates it with the run/session, and returns the result to the agent.
11. An administrator can inspect the conversation, tool outcome, errors, and trace correlation.

## Scenario B: Developer-managed React assistant

1. A developer installs the IUI React SDK.
2. The developer configures the same assistant/project and an authenticated session endpoint.
3. The SDK renders the same conversation and structured UI capabilities.
4. The host app supplies only explicitly allowed context and action capabilities.
5. The API keys and tool secrets remain server-side.

## Scenario C: Self-hosted mode

1. An operator starts the documented Docker Compose deployment.
2. The system applies database migrations and reports health.
3. A local organisation can complete Scenarios A and B using its own provider credentials.
4. Core functionality does not require an IUI-hosted service.

## Quality gates

- Cross-tenant request is denied even if a caller tampers with IDs.
- Expired, wrong-audience, wrong-project, or revoked embed token is denied.
- Unapproved origin cannot create a session.
- Invalid tool args/result or UI props fail closed with a safe error.
- Tool timeouts and retries do not duplicate side effects.
- Run event sequence remains ordered and reconnect behavior is tested.
- No raw prompt, secret, or sensitive result is emitted to telemetry by default.
- Same assistant configuration works in both entry points.
