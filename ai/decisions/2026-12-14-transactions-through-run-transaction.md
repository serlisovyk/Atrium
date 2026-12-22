# A model is queried only through the service of its owner, and a transaction is not passed along

Date: 2026-12-14 · Status: partly superseded by 2026-12-14-repository-per-model-access-leaf.md

## Context

The first owner rule made the caller's transaction client the last parameter of every method of an
owner (66 signatures, 21 files). A caller that forgot it sent the query outside the transaction, and
no type or test noticed.

## Decision

- Every Prisma model has one owner module (`ai/map/api/models.md`); only its services query it. The
  access leaves (`leaf-access-services`) stay the second readers of membership and project
  visibility.
- Another module calls a method of the owner's service, which returns a row, `null` or a boolean;
  the caller throws its own error (`TasksService.findId` throws the task `404`). A relation filter
  and a nested `select` are fine in a query of one's own model; a nested write into another model is
  not.
- The task writes that a status or a member change causes live in the leaf `tasks/cascade`.
- **New:** `PrismaService` keeps the client of the open transaction in an `AsyncLocalStorage`.
  Models are reached only through `this.prisma.db`: the open transaction's client, else the base
  one. `runTransaction(run)` opens a transaction around the callback; a call inside an open one
  joins it, so an error anywhere rolls all back. No method takes a client as a parameter, and
  `$transaction` is private to `PrismaService`.

## Consequences

- Work started inside `runTransaction` and not awaited (`setImmediate`, a queue) would carry the
  client of a closed transaction and fail: the callback awaits everything it starts.
- Postgres aborts a transaction on a failed statement, so a unique violation is still caught outside
  it.
- `requestContextStorage` stays a separate `AsyncLocalStorage`.
- Rejected: the client as a parameter (the old way); a `@RunTransaction()` decorator (it fits about
  5 of 37 transactions, the rest publish, throw or catch after the commit; to revisit with a
  repository layer); a proxy for a nested `$transaction`; transaction options until one is needed; a
  repository layer (`scope.md`; `repository-per-model-access-leaf` replaced this point: the queries
  are written in a repository per model).
