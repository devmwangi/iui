<p>
  <img src="./apps/studio/public/logo.svg" alt="IUI logo" width="48" height="38" />
</p>

# IUI — Intelligent UI Platform

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
[![Status: v0.1.0-alpha](https://img.shields.io/badge/status-v0.1.0--alpha-orange.svg)](#current-status)

**The infrastructure for interactive AI experiences.**

IUI is a hybrid open-source and hosted platform for building, embedding, and operating AI assistants that understand application context, execute authorized tools, and render dynamic interactive interfaces.

> Initiated by **Dev Mwangi** · Sponsored by **TerraSept Solutions**

## Product shape

IUI has two product surfaces over one shared foundation:

1. **Build with IUI** — APIs, SDKs (`@iui/contracts`, `@iui/ui-catalog`, `@iui/sdk-core`, `@iui/sdk-react`, `@iui/integration-ai-sdk`), CLI (`@iui/cli`), and renderers for developers embedding AI into existing apps.
2. **Build on IUI** — IUI Studio and Cloud (self-hosted or hosted SaaS) for organisations to configure assistants, knowledge, models, tools, branding, deployment, and operations.

Both surfaces share the same tenant model, assistant configuration, runtime, tool authorization, event history, and UI rendering contracts.

## Quickstart (Self-hosted Docker Compose)

```bash
cp .env.example .env
# Set strong values for IUI_EMBED_JWT_SECRET, IUI_ENCRYPTION_KEY_V1, and BETTER_AUTH_SECRET
docker compose -f infra/docker-compose.yml --profile full up --build
```

- **Studio UI:** `http://localhost:3000`
- **API Health:** `http://localhost:4000/health`
- **PostgreSQL 18 + pgvector:** `127.0.0.1:5433`

## Developer SDKs & CLI

```bash
# Scaffold or check your local setup
npx @iui/cli init
npx @iui/cli doctor

# Install the SDK packages
pnpm add @iui/sdk-react @iui/sdk-core @iui/ui-catalog @iui/contracts
```

> Packages are prepared for `@iui/*` `v0.1.0-alpha.0` npm publication under Apache-2.0.

## Start here

1. [`AGENTS.md`](./AGENTS.md) — instructions for agents and contributors.
2. [`PRODUCT.md`](./PRODUCT.md) — product boundaries and target users.
3. [`ARCHITECTURE.md`](./ARCHITECTURE.md) — logical architecture and runtime boundaries.
4. [`TECH_STACK.md`](./TECH_STACK.md) — recommended foundations and adoption decisions.
5. [`ROADMAP.md`](./ROADMAP.md) — phases and explicit non-goals.
6. [`SECURITY.md`](./SECURITY.md) — security model and reporting.
7. [`THIRD_PARTY_AND_LICENSES.md`](./THIRD_PARTY_AND_LICENSES.md) — dependency provenance and licenses.
8. [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md) — community guidelines.

## Current status

**v0.1.0-alpha** — modular monolith with PostgreSQL 18 RLS persistence, Better Auth session authentication, schema-validated generative UI, live Gemini streaming playground in Studio, embed loader, and publishable `@iui/*` SDK + CLI packages.

See [`docs/implementation/INITIAL_BACKLOG.md`](./docs/implementation/INITIAL_BACKLOG.md) and [`MEMORY.md`](./MEMORY.md) for current milestone progress.

## License

Licensed under the [Apache License, Version 2.0](./LICENSE). Copyright 2026 Dev Mwangi and TerraSept Solutions.
