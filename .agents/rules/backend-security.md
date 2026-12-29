---
trigger: glob
globs: "apps/api/**/*.ts, packages/**/*.ts, integrations/**/*.ts"
description: "Backend authorization, tenancy, secrets, tools, and untrusted-input rules."
---

# Backend security rules

- Resolve organisation/project scope from a verified session or server-side credential, never from an untrusted body field alone.
- Authorize every read/write/action against tenant, project, principal, assistant, and capability policy.
- Do not trust model output, retrieved documents, MCP tool metadata, URL content, or tool results.
- Tool executor selection must resolve from a trusted registry, not arbitrary model-supplied URLs or code.
- Validate tool args/results, apply timeouts and size limits, and record idempotency/audit metadata.
- Use least-privilege credentials and keep secrets server-side; encrypt stored credentials and support rotation.
- Protect URL ingestion against SSRF, private network targets, unsafe redirects, and DNS rebinding.
- Rate-limit public and expensive operations and enforce spend/usage policies.
- Emit safe structured logs; redact secrets and sensitive payloads.
- Add cross-tenant denial tests for every new tenant-owned repository/service path.
