# Transactions through `PrismaService.runTransaction`

**Goal:** MY-674. Behavior does not change, so there is no spec: responses, error codes and the
order "commit, then the socket event" stay as they are. `apps/api` only.

**Decisions:** `model-owner-services` (one point changes: the caller's client is no longer passed as
a parameter; a new record says so), `realtime-events-after-saving`, `task-history-apart-from-audit`.

## Author's answers (issue, 2026-12-13 and 2026-12-14)

- `AsyncLocalStorage` and `runTransaction(callback)`: yes. No `@RunTransaction()` decorator, no
  proxy for a nested `$transaction` (the join is a check in `runTransaction`, and `$transaction` is
  no longer visible outside `PrismaService`).
- The getter is named `db`: `this.prisma.db.<model>`.
- No transaction options: `runTransaction(run)` takes only the callback.
- Three code commits, each building and passing the tests, then a separate `docs:` commit: the base
  with the new API next to the old one, then the callers, then the removal of the old API (a
  per-domain switch does not compile once `PrismaService` stops extending `PrismaClient`).

## Choices made in this plan

- **`PrismaService`** is a composition: a private `PrismaClient` with the `PrismaPg` adapter, a
  private `AsyncLocalStorage<Prisma.TransactionClient>` (not `requestContextStorage`), and
  - `get db(): Prisma.TransactionClient`: the client of the open transaction, else the base client;
  - `runTransaction<Result>(run: () => Promise<Result>): Promise<Result>`: inside an open
    transaction it calls `run()` (the join, so an error in a nested call rolls both back); otherwise
    `client.$transaction((transaction) => storage.run(transaction, run))`. `isDatabaseUp` and
    `onModuleDestroy` use the private client.
- **Services:** every `this.prisma.$transaction(async (transaction) => …)` becomes
  `this.prisma.runTransaction(async () => …)`; what follows its `await` (events, `disconnectUser`, a
  `throw`, a caught unique error) stays outside. A method of an owner loses its client parameter
  (`client: DbClient<…> = this.prisma`, `transaction: Prisma.TransactionClient`) and queries
  `this.prisma.db.<model>`; a call loses the matching argument. Every `this.prisma.<model>` becomes
  `this.prisma.db.<model>`. `DbClient` is removed from `prisma.types.ts` and the barrel.
- **Test support:** `fakePrisma` gets `db` (itself, so the specs that read `fakePrisma.<model>` stay
  as they are) and `runTransaction`, which snapshots the rows and restores them on an error, as
  `$transaction` did; the specs that name `$transaction` name `runTransaction`.
- **Docs:** a new decision record (it changes a point of `model-owner-services`);
  `architecture/api.md` "Data access", including the ban on work started inside `runTransaction` and
  not awaited (it would carry the client of a closed transaction); `style/typescript.md` (the
  `DbClient` rule goes); the API maps; the archive index.

## Tasks (commits)

1. `docs:` this plan.
2. `refactor:` `PrismaService` still extends `PrismaClient` and gains `db` and `runTransaction` next
   to the old API; the integration test of `runTransaction` first, seen failing (rollback on an
   error; a nested call joins the outer transaction and an error in it rolls both back; `db` is the
   base client outside a transaction and the transaction client inside it).
3. `refactor:` the modules and the tests move to `this.prisma.db` and `runTransaction`; the client
   parameters and the `DbClient` usages go; `fakePrisma` gets `db` and `runTransaction`.
4. `refactor:` `PrismaService` becomes a composition (private client with `PrismaPg`); `DbClient` is
   deleted.
5. `docs:` the decision record, the rules, the maps, the indexes.

## Verification

The six checks of `AGENTS.md`, the API integration suite on a throwaway Postgres after
`prisma migrate deploy`, and a manual call of the endpoints of every domain that has a transaction
against a server on its own port.
