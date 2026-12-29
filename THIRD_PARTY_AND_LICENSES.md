# Third-Party Software and Source Provenance

This document is a working register, not legal advice. The license in the exact version/tag/package distributed with IUI controls. Recheck every dependency at install time and before publishing. Keep upstream copyright and license notices when copying code.

## Intended core dependencies

| Project | Planned use | Reported license | Adoption mode | Notes |
|---|---|---|---|---|
| assistant-ui | React chat primitives/runtime adapters | MIT | Package dependency + source components | Custom backend supported; do not let it own IUI domain logic. |
| Vercel AI SDK | Model/provider/tool streaming | Apache-2.0 | Package dependency | Direct provider packages supported; AI Gateway is optional. |
| shadcn/ui | Studio and component primitives | MIT | Copy-in source | Components become IUI-owned source; preserve any copied notices. |
| A2UI | Declarative generative UI protocol/renderer | Apache-2.0 | Protocol/SDK dependency | Pin protocol version and add conformance tests. |
| AG-UI | Agent/frontend event interoperability | MIT | Adapter dependency | IUI retains its internal event history and authorization model. |
| MCP TypeScript SDK | MCP clients/servers | Verify exact package version | Adapter dependency | Current main docs describe v2; v1 is a separate branch. Audit package license and v2 stability before install. |
| Tool UI | Candidate source for tool-result components | MIT | Selective copy/adapt only | Repository archived Sep 26, 2026. Preserve license and source attribution; not an upstream dependency. |
| json-render | Alternative constrained UI renderer | Verify exact package version | Spike only | Benchmark against A2UI before choosing. |
| TanStack Table | Data grid state/logic | MIT | Package dependency | IUI owns markup and theme. |
| Recharts | Charts | MIT | Package dependency | Use for safe, bounded chart payloads. |
| Better Auth | Authentication, sessions, orgs | MIT | Package dependency | Verify feature/plugin entitlements for SSO/self-service use. |
| Drizzle ORM | DB queries/migrations | Apache-2.0 | Package dependency | Keep migrations committed and review SQL. |
| PostgreSQL | Primary database | PostgreSQL License | Service dependency | Permissive open-source license. |
| pgvector | Vector search extension | PostgreSQL License | DB extension | Same database for relational and vector data. |
| Zod | Runtime schema validation | MIT | Package dependency | Use for all untrusted external payloads. |
| OpenTelemetry JS | Traces/metrics instrumentation | Apache-2.0 | Package dependency | Avoid collecting sensitive message content by default. |
| BullMQ | Background jobs | Verify exact package version | Optional dependency | Introduce only when ingestion/long jobs need a queue; design jobs as idempotent. |
| unpdf | PDF text extraction | MIT | Optional parser dependency | Test real-world PDFs; scanned PDFs need a different OCR path. |

## Competitor/source-use caution

- Dify's published source license includes additional terms, including restrictions around operating a multi-tenant service without authorization and frontend branding. Do not use it as an IUI SaaS base without explicit legal review.
- Chatvia's published license is based on MIT but adds conditions including attribution and separate SaaS-related licensing. Use it for market research, not source reuse by default.
- CopilotKit is a strong architecture/product benchmark and is MIT-licensed in its main repository. Reuse protocols or components only where the specific package license and integration make sense; avoid embedding CopilotKit as a second platform inside IUI.
- Chatbase is a commercial competitor benchmark, not a foundation to copy.

## Copy-in provenance record template

For every copied/adapted component, add a row here:

| Local path | Upstream project | Exact upstream URL | Commit/tag | License | Changes made | Date |
|---|---|---|---|---|---|---|
| `apps/studio/src/styles/openui-theme.css` | `thesysdev/open-intelligent-ui` | https://github.com/thesysdev/open-intelligent-ui/blob/main/src/lib/components/theme.css | `main` (PR #45+ MIT) | MIT | Copied verbatim for `@openuidev/intelligent-ui-library` design tokens | 2026-12-29 |
| `apps/studio/src/styles/openui-components.css` | `thesysdev/open-intelligent-ui` | https://github.com/thesysdev/open-intelligent-ui/blob/main/src/lib/components/components.css | `main` (PR #45+ MIT) | MIT | Copied verbatim for `@openuidev/intelligent-ui-library` component styles | 2026-12-29 |
| `apps/studio/src/lib/openui-programs.ts` | `thesysdev/open-intelligent-ui` | https://github.com/thesysdev/open-intelligent-ui/tree/main/src/app/gallery | `main` (PR #45+ MIT) | MIT | Adapted 4 local interactive OpenUI Lang demo programs | 2026-12-29 |

## Release checklist

- [x] Generate a complete dependency license inventory for the release artifact (`pnpm licenses list --prod --json` on 2026-12-29: 391 MIT, 27 ISC, 18 Apache-2.0, 5 BSD-3-Clause, 2 MPL-2.0, 1 BSD-2-Clause, 1 0BSD, 1 CC-BY-4.0, 1 CC0-1.0, 1 `(AFL-2.1 OR BSD-3-Clause)`, 1 `Apache-2.0 AND LGPL-3.0-or-later`).
- [x] Identify transitive dependencies with copyleft, source-available, commercial, or non-standard terms:
  - `@img/sharp-win32-x64@0.35.6` (`Apache-2.0 AND LGPL-3.0-or-later`): optional Next.js image-optimization dep in `apps/studio` only; never shipped inside `@iui/*` npm SDKs.
  - `lightningcss@1.33.0` (`MPL-2.0`, unmodified): Tailwind CSS v4 build dependency in `apps/studio` only; never shipped inside `@iui/*` npm SDKs.
- [x] Preserve MIT/Apache/PostgreSQL notices and `NOTICE` files where required.
- [x] Confirm all vendored source has provenance and license text.
- [x] Confirm no demo keys, customer data, or private assets were copied.
- [ ] Obtain legal review for any license that restricts SaaS, multi-tenancy, branding, or redistribution.
