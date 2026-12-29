# 05 — Company Assistant Lifecycle

## Configuration lifecycle

1. Create organisation.
2. Create project and environment.
3. Invite members and assign roles.
4. Create assistant and draft version.
5. Configure instructions and one or more model/provider connections.
6. Add knowledge sources and wait for ingestion/evaluation.
7. Register tools with schemas, capabilities, credentials, and approval policy.
8. Set branding and welcome experience.
9. Configure allowed origins and session exchange.
10. Publish immutable assistant version to an environment.
11. Embed the experience or use IUI SDK.
12. Observe conversations, tool outcomes, errors, usage, and feedback.
13. Create a new draft version; publish/rollback with explicit version semantics.

## Assistant configuration boundaries

Persist configuration separately from secrets. Version user-facing assistant settings so active runs can pin a stable version. Provider credentials should be encrypted server-side and never returned to the browser.

## Studio MVP screens

- Organisation/project switcher.
- Assistants list and create flow.
- Assistant configuration (instructions, model, knowledge, tools, appearance).
- Test/playground panel.
- Publish/embed page.
- Conversations and run details.
- Basic usage/health overview.

Do not build a visual workflow editor in the first release. A clear form-based configuration experience is enough to prove the product.
