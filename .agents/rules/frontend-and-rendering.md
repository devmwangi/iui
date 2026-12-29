---
trigger: glob
globs: "**/*.tsx, **/*.css, **/*.scss"
description: "Frontend, accessibility, generated UI, and embed rendering rules."
---

# Frontend and rendering rules

- Follow the existing IUI design tokens and component conventions; do not add a parallel design system.
- Generated UI is declarative data rendered through a trusted registered catalog.
- Validate component props and action payloads; fail closed on unknown component types or schema versions.
- Never inject arbitrary HTML or execute generated JavaScript/JSX.
- Make all interactive components keyboard accessible and provide visible focus states.
- Implement loading, empty, error, disabled, and success states.
- Keep chat renderer components independent from the IUI backend transport.
- For iframe messaging, validate origin, schema, nonce, and message type.
- Do not place model-provider or tool secrets in browser code.
