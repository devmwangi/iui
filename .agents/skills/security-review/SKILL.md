---
name: security-review
description: "Threat-models and reviews IUI changes involving authentication, tenant isolation, embeddings, tools, approvals, knowledge ingestion, external integrations, or generated UI."
---

# IUI Security Review

1. Identify assets, trust boundaries, attacker-controlled inputs, and possible side effects.
2. Verify tenant and project scope comes from authenticated server-side context.
3. Check authentication, authorization, audience, expiry, revocation, origin, and capability restrictions.
4. Check whether secrets or sensitive data can reach browser bundles, URLs, logs, traces, errors, or model context.
5. Validate every payload and enforce size, time, rate, and resource limits.
6. For tools, inspect executor allowlisting, least privilege, side effects, approval policy, idempotency, and audit trails.
7. For generated UI, inspect schema allowlist, action dispatch, URL handling, and absence of code execution.
8. For URL/file ingestion, review SSRF, redirects, MIME sniffing, parser exploits, archive bombs, malware, and deletion paths.
9. Add exploit-oriented regression tests, especially cross-tenant denial and invalid token/origin cases.
10. Report findings by severity with precise file/line references and concrete remediation. Do not claim a security audit is complete after a cursory review.
