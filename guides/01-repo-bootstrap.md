# 01 — Repository Bootstrap

## Workspace shape

Start small:

```text
apps/
  api/                 # NestJS modular API/runtime
  studio/              # Next.js control-plane UI
packages/
  contracts/           # Zod schemas and public types
  sdk-core/            # framework-neutral client
  sdk-react/           # React integration
  ui-catalog/          # component schemas and registry
integrations/
  ai-sdk/              # model/tool adapter
  a2ui/                # A2UI protocol/renderer adapter
examples/
  react-embedded/      # developer proof
infra/
  docker-compose.yml
```

Add modules only when there is real implementation. A single `packages/contracts` is preferable to eight empty packages.

## Bootstrap constraints

- Use pnpm workspaces and Turborepo with a committed lockfile.
- Pin Node.js through a repo-level version file after checking current LTS and all package engine constraints.
- Enable TypeScript strict mode in base config.
- Use ESM consistently unless an unavoidable dependency requires otherwise.
- Configure lint, formatting, typecheck, tests, and build in the root task graph.
- Use environment schemas; fail fast when required secrets are missing.
- Provide `.env.example` with dummy values only.
- Provide Docker Compose for PostgreSQL (with pgvector), API, Studio, and worker if needed.
- Do not add Redis until a queue-backed job actually requires it.

## Initial package candidates

- API: `@nestjs/core`, `@nestjs/common`, one current platform adapter.
- Frontend: `next`, `react`, `react-dom`, `tailwindcss`, `shadcn`-managed components.
- Validation: `zod`.
- Database: `drizzle-orm`, `drizzle-kit`, PostgreSQL driver.
- Auth: `better-auth`.
- Model integration: `ai` plus exactly one provider package for the first demo.
- Chat UI: `@assistant-ui/react` plus the current compatible runtime adapter.
- Tables/charts: add `@tanstack/react-table` and `recharts` only when first surface requires them.

Check upstream installation instructions before copying command lines. Versions and package splits change.

## First local checks

- `pnpm install` succeeds from a clean checkout.
- Typecheck and lint succeed.
- Database can be started, migrated, and reset in local dev.
- API health endpoint reports database readiness.
- Studio can authenticate against the local API.
- No provider secret is referenced in client-side bundles.
