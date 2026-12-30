<div align="center">
  <img src="./apps/studio/public/logo.svg" alt="IUI" width="52" height="42" />
  <h1>IUI</h1>
  <p><strong>Free, open-source, self-hosted intelligent UI platform for AI assistants and agents.</strong></p>
  <div>
    <a href="https://opensource.org/licenses/Apache-2.0">
      <img src="https://img.shields.io/badge/License-Apache_2.0-brightgreen.svg?style=flat" alt="License: Apache 2.0" />
    </a>
  </div>
</div>

---

**IUI** is an open-source interaction infrastructure and studio platform for building, embedding, and operating AI assistants that understand application context, execute server-authorized tools, and render schema-validated interactive interfaces. Run the modular monolith on your own infrastructure with PostgreSQL 18 + pgvector, or embed the `@iui/*` SDKs directly into any React or TypeScript application—with zero mandatory cloud accounts or subscriptions.

## Core Capabilities

- **Four-Plane Shared Runtime** — Unifies Control, Interaction, Experience, and Integration planes in a modular monolith so Studio, embedded widgets, and React SDKs run over the exact same tenant model, policy engine, and `iui/1` event lifecycle.
- **Schema-Validated Generative UI** — Models stream structured component payloads verified fail-closed by [Zod 4](https://zod.dev) (`@iui/ui-catalog`) and rendered via `@iui/sdk-react` with zero arbitrary JavaScript execution or raw HTML injection.
- **Server-Authorized Tools & Approvals** — Executes tools strictly server-side with capability checks, argument/output validation, timeouts, idempotent receipts, and explicit approval gates for consequential actions.
- **Multi-Tenant Isolation & Security** — Enforces [PostgreSQL 18](https://www.postgresql.org) Row-Level Security (`SET LOCAL app.current_tenant`) per organisation, verified [Better Auth](https://www.better-auth.com) sessions, AES-256-GCM keyring secret encryption, hashed project API keys, and origin-allowlisted short-lived embed tokens.
- **Provider-Agnostic Adapters & Built-in Studio** — Wraps the [Vercel AI SDK](https://sdk.vercel.ai) behind clean ports and ships a Next.js **IUI Studio** control plane for configuring assistants, encrypted model keys, live streaming playgrounds, and sandboxed iframe embed snippets.

## Quick Start

### Using the SDKs & CLI

```bash
# 1. Scaffold config, env template, and starter React component
npx @iui/cli init
npx @iui/cli doctor

# 2. Install the @iui/* SDK packages
pnpm add @iui/sdk-react @iui/sdk-core @iui/ui-catalog @iui/contracts
```

### Self-Hosting with Docker Compose

```bash
# 1. Configure environment secrets (never commit .env)
cp .env.example .env

# 2. Launch PostgreSQL 18 + pgvector, API, and Studio
docker compose -f infra/docker-compose.yml --profile full up --build
```

Open `http://localhost:3000` for **IUI Studio** and `http://localhost:4000/health` to verify the API runtime.

## Packages

| Package | Purpose |
| --- | --- |
| `@iui/contracts` | Shared Zod 4 schemas, `iui/1` event envelopes, and DTOs |
| `@iui/ui-catalog` | Versioned UI component schemas and fail-closed validator |
| `@iui/sdk-core` | Framework-neutral client SDK, SSE parser, and deduplicator |
| `@iui/sdk-react` | React 19 surface renderer with zero host CSS dependency |
| `@iui/integration-ai-sdk` | Vercel AI SDK `ModelProvider` streaming adapter |
| `@iui/cli` | Zero-dependency project scaffolder (`init`) and diagnostics (`doctor`) |

## Documentation & Project Governance

- **Product & Architecture:** [PRODUCT.md](PRODUCT.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [TECH_STACK.md](TECH_STACK.md)
- **System Blueprint & Risks:** [docs/architecture/SYSTEM_ARCHITECTURE.md](docs/architecture/SYSTEM_ARCHITECTURE.md) · [docs/architecture/TECHNICAL_RISKS.md](docs/architecture/TECHNICAL_RISKS.md)
- **Roadmap & Backlog:** [ROADMAP.md](ROADMAP.md) · [docs/implementation/INITIAL_BACKLOG.md](docs/implementation/INITIAL_BACKLOG.md)
- **Contributing, Conduct & Security:** [CONTRIBUTING.md](CONTRIBUTING.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) · [SECURITY.md](SECURITY.md)

## License & Stewardship

Initiated by **Dev Mwangi** and sponsored by **TerraSept Solutions**. Licensed under the [Apache License, Version 2.0](LICENSE); see [THIRD_PARTY_AND_LICENSES.md](THIRD_PARTY_AND_LICENSES.md) for third-party and upstream attribution notices.
