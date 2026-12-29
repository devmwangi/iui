# IUI Product Definition

## Positioning

**IUI is the infrastructure and platform for interactive AI experiences.** It gives developers and organisations a shared way to build, embed, and operate assistants that understand application context, use authorized tools, and present interactive interfaces rather than only text.

## Two product surfaces, one foundation

### IUI Infrastructure — build with IUI

For product and engineering teams integrating AI into an existing application.

- Headless conversation/runtime API.
- React SDK and embeddable website experience.
- UI renderer and component catalog.
- Tool and agent integration adapters.
- Application context and host action bridge.
- Conversation/event persistence and observability.
- Self-hostable runtime.

### IUI Studio / Cloud — build on IUI

For organisations that want to configure assistants without implementing the full experience.

- Organisation, project, member, and role management.
- Assistant creation, instructions, model configuration, versioning, and deployment.
- Knowledge sources and ingestion status.
- Tool configuration, credentials, and permission policies.
- Appearance, welcome message, and embed configuration.
- Conversation inspection, feedback, traces, and usage controls.
- Hosted management and optional managed operations.

Studio is a control plane. It does not own a second agent runtime. It stores configuration consumed by the same runtime exposed through IUI APIs and SDKs.

## Primary users

1. **Software developers** embedding contextual assistants in products such as ERP, healthcare, commerce, developer tools, and internal systems.
2. **Product teams** building assistant experiences with their own data, actions, and design system.
3. **Organisation administrators** creating knowledge-backed support or internal assistants through Studio.
4. **Platform/enterprise teams** needing self-hosting, identity integration, governance, auditability, and data control.

## Differentiation

- Application context is a first-class input, supplied by the host app under explicit permission.
- Tools are authorized capabilities, not arbitrary functions the model can call without policy.
- Responses can be text, structured data, generated UI surfaces, and action requests.
- The same assistant configuration and runtime works in Studio-managed embeds and developer-authored applications.
- Model, agent framework, and UI renderer integrations are adapters rather than hard dependencies in domain logic.
- Hosted and self-hosted operation are designed together.

## Product boundaries

IUI does **not** need to build its own:

- Foundation model or model gateway.
- General-purpose agent framework.
- Database engine or vector database.
- Authentication cryptography or OAuth implementation.
- General-purpose design system.
- Proprietary generative UI protocol before testing existing standards.

IUI does need to own:

- Product domain model and tenant governance.
- Runtime lifecycle and policy enforcement.
- Stable public developer contracts.
- Integration adapter boundaries.
- Assistant deployment and configuration lifecycle.
- Safe component catalog composition and host-application bridge.
- Operational guarantees, security model, and developer experience.

## What the MVP proves

A single assistant can be configured in Studio, use one model and one authorized tool, render a validated interactive component, and be consumed through both a website embed and the React SDK. The exact same runtime must power both.

## Product success criteria

- A developer can embed a working assistant without understanding internal orchestration.
- An administrator can deploy a simple knowledge-backed assistant without building a frontend.
- The host application can safely supply context and expose scoped actions.
- A generated UI action can return a typed result to the active conversation.
- A self-hosted deployment can perform the same core workflow as hosted IUI.
