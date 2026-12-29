---
name: add-provider-adapter
description: "Adds an LLM, agent framework, event protocol, or external integration behind an IUI-owned adapter interface."
---

# Add an Adapter

1. Identify which port is being implemented: model, agent runtime, protocol, tool, identity, knowledge, or storage.
2. Inspect the current adapter interface and tests before changing the contract.
3. Verify the upstream package, official docs, exact version, license, supported runtimes, auth model, and deprecation notices.
4. Keep upstream request/response types inside the adapter package.
5. Normalize events, errors, cancellation, usage, and tool results into IUI-owned types.
6. Handle credentials only on the server and redact them from logs/traces.
7. Validate incoming/outgoing schemas and enforce timeouts/resource limits.
8. Add contract tests for success, malformed data, provider errors, cancellation, rate limits, and reconnect behavior.
9. Document capabilities and gaps; mark support as experimental until conformance tests pass.
