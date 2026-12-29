---
trigger: glob
globs: "**/*.ts, **/*.tsx, **/*.mts, **/*.cts"
description: "TypeScript, package-boundary, and runtime-safety rules for IUI source files."
---

# TypeScript and package rules

- Use TypeScript strict mode and explicit public API types.
- Avoid `any`; validate `unknown` at boundaries.
- Keep domain packages free of provider-specific SDK types.
- Do not import across package internals; expose intentional public entrypoints.
- Keep runtime code server-only when it handles secrets, credentials, or private data.
- Validate every JSON payload with the shared schema before using it.
- Do not use `eval`, `Function`, dynamic source execution, or arbitrary model-generated code.
- Prefer small cohesive modules over generic abstraction layers without multiple real use cases.
- Add tests for state transitions, authorization decisions, and failure paths.
