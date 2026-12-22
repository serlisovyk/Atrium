# One repository per model, inside the owner module; the access leaf keeps its own reads

Date: 2026-12-14 · Status: partly superseded by
2026-12-18-repository-per-module-and-method-names-by-layer.md

## Context

The first repository decision put every query of a model in one repository of the owner module, not
exported. `workspaces/access` is a leaf (`leaf-access-services`) and the second reader of
`membership`, whose owner is `workspaces/members`. `members` imports `access` for the guard behind
`@WorkspaceMember`, so `access` calling `MembersService` would be a cycle, and
`MembershipsRepository` is not exported.

## Decision

- Every model has one repository in its owner module (the name, one per module, and the method names
  are replaced by `repository-per-module-and-method-names-by-layer`): `<model>.repository.ts`, class
  `<Model>Repository`, a provider of the module and **not** exported. Another module still calls the
  owner's service, which keeps a thin method over the repository for it.
- The repository file holds only the class and its Prisma queries, and reads `this.prisma.db`, so it
  joins an open transaction by itself. The `*_SELECT` constants stay in `<module>.constants.ts`, the
  row and page types in `<module>.types.ts`. Its methods are named by what the query means; there is
  no generic CRUD.
- The service holds the access checks, the errors (`404`, `409`), the dates and the mapping. A
  unique or not-found error passes through the repository and the service catches it. The service
  opens `runTransaction`.
- A raw query builder (`*.sql.ts`) stays a pure builder of `Prisma.Sql`; the repository runs it.
- A repository has no unit test of its own: the integration tests on PostgreSQL cover its queries.
- **Exception:** a leaf that reads a model it does not own (`workspaces/access` reads `membership`)
  has its own small repository (`WorkspaceAccessRepository`) with only those reads, so the leaf
  stays free of the owner module. The owner repository keeps the writes and its own reads.

## Consequences

- A query is found by model, in one file; a service reads as the rules of the feature.
- A membership read exists twice by design: in `MembershipsRepository` (the members feature) and in
  `WorkspaceAccessRepository` (the leaf); a change of the model touches both.
- Rejected: `WorkspaceAccessService` calling `MembersService` (a module cycle with the guard);
  exporting `MembershipsRepository` (it brings back the reads that
  `transactions-through-run-transaction` removed); one generic repository for every model, selects
  and row types inside the repository file, a `@RunTransaction()` decorator.
