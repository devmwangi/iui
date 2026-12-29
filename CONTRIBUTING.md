# Contributing to IUI

IUI is initiated by Dev Mwangi and sponsored by TerraSept Solutions.

## Before opening a change

- Read `AGENTS.md`, `PRODUCT.md`, and the relevant guide.
- Keep changes inside the relevant module boundary.
- Prefer existing foundations and adapters over local reimplementations.
- Add or update an ADR when changing product/architecture/technology decisions.
- Add tests for new behavior and security boundaries.

## Expected change description

Every meaningful pull request should explain:

1. User/developer problem being solved.
2. Product surface affected (Infrastructure, Studio/Cloud, or shared runtime).
3. Contracts and schemas changed.
4. Tenant, auth, data-retention, and tool-execution implications.
5. Dependencies added and license status.
6. Tests and verification performed.
7. Follow-up work or known limitations.

## Quality gates

Run the repository's configured formatter, linter, type checker, unit/integration tests, and production build. Do not invent command names; use the scripts actually defined in the current package manifests.

## Upstream code

If adapting upstream code, preserve notices and record provenance in `THIRD_PARTY_AND_LICENSES.md`. Do not copy an entire project when a package, protocol adapter, or a few well-scoped components solve the need.
