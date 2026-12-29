---
name: add-generative-ui-component
description: "Adds a safe, schema-validated component to the IUI generative UI catalog, including user actions and renderer tests."
---

# Add a Generative UI Component

1. Confirm the real workflow that needs the component; avoid adding decorative components without a use case.
2. Inspect the current renderer, catalog registration, design tokens, and protocol version.
3. Define a Zod props schema and explicit versioned component identifier.
4. Define action schemas separately from display props. Actions must resolve to trusted server-side capabilities.
5. Set bounds for payload bytes, nesting, list length, strings, numbers, render time, and image/media URLs.
6. Implement accessible rendering plus loading/empty/error/disabled/success states.
7. Add safe example fixtures; never use customer data or live credentials.
8. Add tests for valid/invalid props, unknown schema version, oversized data, keyboard use, and action round-trip.
9. Update component catalog docs and mark support status.
10. Never execute model-generated source code or raw HTML.
