---
name: api-repository
description: Move the Prisma queries of one API module into a repository, behavior unchanged. Use when a task says "repository in <domain>".
---

# Move a module to a repository

Rules: `ai/rules/architecture/api.md` (Data access), decisions
`repository-per-module-and-method-names-by-layer`, `cascade-leaf-writes-own-repository`; names,
methods and `select`: `ai/rules/architecture/api-modules.md`. The pilot to copy: `identity/users`
(`UsersRepository`), `identity/sessions`, `identity/password-reset`, `audit`.

1. **Baseline.** Run the unit and e2e tests and the API integration suite green before you touch
   anything: they are the safety net, a repository has no test of its own. Behavior, errors and the
   order inside a transaction do not change.
2. **One repository per module**: `<module>.repository.ts` (`SessionsRepository`, not
   `RefreshTokensRepository`) next to the owner service, holding the models of the module
   (`ai/map/api/models.md`), `@Injectable()`, constructor `PrismaService`, queries on
   `this.prisma.db` only. Add it to the module's `providers`, never to `exports`.
3. **Move, do not rewrite.** Take each query as it is, with its `where`, `select`, `orderBy`; only
   the queries move: the `*_SELECT` constants stay in `<module>.constants.ts`, the row types, page
   shapes and input types (`NewUser`) in `<module>.types.ts`; the repository file holds the class
   only (a constant used by the service only for a message stays). Name the method with the prefix
   of data and only the prefix changed (`findByEmail` is `selectByEmail`, `deleteOfUser`; a domain
   verb becomes the field: `markRotated` is `updateRotatedAt`); the service keeps its own domain
   name (`rotate`, `removeExpired`); two queries of one meaning in the service are one method.
   ESLint fails a repository method without a prefix and a service method with one.
4. **A conditional write stays one method.** An `updateMany` that makes a step one-time returns
   whether it changed a row (`updateUsed(...)`: `Promise<boolean>`); the service decides what a
   `false` means.
5. **The service keeps** the access checks, the thrown HTTP errors, the `catch` of a unique
   (`isUniqueConstraintError`) or not-found (`isNotFoundError`) error, the dates (`new Date()` is
   passed in), hashing, mapping, and `this.prisma.runTransaction`. After the move it never reads
   `this.prisma.db`.
6. **Foreign modules** keep calling the service. A service method they use stays, as a one-line
   layer over the repository. Re-export a row type they need from the feature's `index.ts`; the
   repository class is not exported. **A leaf** that reads or writes a model it does not own
   (`workspaces/access`, `membership`; `tasks/cascade`, `task`) has its own repository
   (`WorkspaceAccessRepository`, `ProjectAccessRepository`, `TaskCascadeRepository`) with only those
   queries: calling the owner's service would be a module cycle.
7. **Raw SQL.** A `*.sql.ts` builder stays and keeps its unit test; the repository calls `$queryRaw`
   with it. A one-line statement moves there too.
8. **Tests.** A spec that builds a service from real providers next to the fake Prisma adds the
   repository to its `providers`. No new spec for the repository; add a test only for behavior that
   was uncovered.
9. **Commits.** One `refactor:` commit per model, tests green after each. Docs (the map row of the
   module) in the last one.
10. **Check.** `pnpm lint` fails on a `this.prisma.db` left in a service; run the six checks, the
    integration suite, and call the module's endpoints by hand, error cases included.
