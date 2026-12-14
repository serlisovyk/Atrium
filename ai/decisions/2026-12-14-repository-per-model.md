# One repository per model, inside the owner module

Date: 2026-12-14 · Status: superseded by 2026-12-14-repository-per-model-access-leaf.md

## Context

`prisma-orm` let services query Prisma directly. A service held the access checks, the errors, the mapping and every
query side by side: `identity` alone had about 29 queries in three services, and a condition such as the one that
makes a refresh token or a reset link one-time sat among the rules around it. `model-owner-services` and
`transactions-through-run-transaction` stay in force: they say who may query a model, not where the query is written.

## Decision

- Every model has one repository in its owner module: `<model>.repository.ts`, class `<Model>Repository`, a provider
  of the module and **not** exported. Another module still calls the owner's service, which keeps a thin method over
  the repository for it.
- The repository file holds only the class and its Prisma queries, and reads `this.prisma.db`, so it joins an open
  transaction by itself. The `*_SELECT` constants stay in `<module>.constants.ts`, the row and page types in
  `<module>.types.ts`. Its methods are named by what the query means; there is no generic CRUD.
- The service holds the access checks, the errors (`404`, `409`), the dates and the mapping. A unique or not-found
  error passes through the repository and the service catches it. The service opens `runTransaction`.
- A raw query builder (`*.sql.ts`) stays a pure builder of `Prisma.Sql`; the repository runs it.
- A repository has no unit test of its own: the integration tests on PostgreSQL cover its queries.
- Domains move one task at a time; `identity` and `audit` are the first. This supersedes the "no repository layer"
  point of `prisma-orm`; the rest of that record stands.

## Consequences

- A query is found by model, in one file; a service reads as the rules of the feature.
- A service spec builds its repository from real providers next to the fake Prisma.
- Rejected: one generic repository for every model (it hides the meaning of a query and grows into a second ORM);
  keeping the selects and row types in the repository file (a repository file holds the class only; constants and
  types keep their own files, as everywhere else); exporting a repository to another module (it brings back the reads that `model-owner-services` removed); a
  `@RunTransaction()` decorator (`transactions-through-run-transaction`).
