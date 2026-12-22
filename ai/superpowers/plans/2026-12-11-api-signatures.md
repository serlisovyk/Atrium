# API signatures and named types

**Goal:** MY-620: the signatures and the type declarations of `apps/api/src` and
`apps/api/tests/support` are easy to read: no destructuring of several fields in a parameter, a
named type for the Prisma client instead of `Pick<…>`, no `X & { … }` in a declaration, no
`satisfies` on a returned literal. Behavior-preserving refactoring: routes, bodies, status codes and
the OpenAPI document do not change, so there is no spec, and the existing tests stay green with
their expectations untouched. Seventh issue of the stage «12. Порядок в API», after MY-619.

**Decisions:** none is touched (`nest-decorator-metadata` only matters for the imports, which keep
their form). **Rules:** `style.md` (TypeScript, Files and names), `testing.md`, `docs.md`.
**Author's answers** (the issue, «Решения автора», 2026-12-10 and 2026-12-11):

- One destructured field in a parameter is fine, two or more are not; callbacks
  (`({ id, title }) =>`) are untouched.
- `Pick<Prisma.TransactionClient, …>` becomes a named type: `DbClient<Model>` =
  `Pick<Prisma.TransactionClient, Model>` in `common/prisma/prisma.types.ts`, exported from
  `@common/prisma`.
- `X & { … }` only with a named interface next to it: `extends`, or `&` when the left side is a
  union.

## 1. Parameters

A function, a method or a controller handler with a destructuring of two or more fields in a
parameter takes a named parameter, and the destructuring is the first line of the body, followed by
a blank line. The scan of the current code (TypeScript AST over `src` and `tests/support`, generated
client excluded) finds 63 such signatures in 37 files; the callbacks it also reports
(`vi.fn(({ where, select }: Args) => …)`, `map`, `flatMap`) stay as they are.

The name of the parameter says what it is, by the kind of its type:

| Type                   | Name      | Type                     | Name                                  |
| ---------------------- | --------- | ------------------------ | ------------------------------------- |
| `*Request`             | `request` | `*Row`                   | `row`                                 |
| `*Query`               | `query`   | `WorkspaceContext`       | `context`                             |
| `*ParamsDto`           | `params`  | `*Options`               | `options`                             |
| `AuditEventInput`      | `event`   | `AuthResult`             | `result`                              |
| `SessionToken`         | `session` | `TaskSnapshotSource`     | `source`                              |
| `RequiredStatusCounts` | `counts`  | `FeedCursor`, `*Scope` … | `cursor`, `scope`, `scene`, `project` |

An arrow with an expression body (`toX = ({ a, b }: T) => ({ … })`) gets a block body with the
destructuring and a `return`. A destructuring with a rename or a rest
(`{ statusId: requestedStatusId, ...fields }`, `{ refreshToken, ...authResponse }`) moves to the
body as it is. A body that already has a variable of the chosen name takes a more specific name
there (the compiler and `no-shadow` show it).

It is done by a throwaway AST codemod (not committed) that edits the source text, then `pnpm format`
and `pnpm lint:fix`; the diff is read in full afterwards.

## 2. The client type

- `prisma.types.ts` gets
  `export type DbClient<Model extends keyof Prisma.TransactionClient> = Pick<Prisma.TransactionClient, Model>`;
  `index.ts` exports it next to `SelectQuery`.
- All 40 `Pick<Prisma.TransactionClient, …>` in `src` (the issue counted 21 before MY-619 split the
  services) become `DbClient<…>`, `'task' | 'taskEvent'` unions included, `'$queryRaw'` too.
  `client: DbClient<'task'> = this.prisma` stays compatible with `PrismaService` and with the
  transaction client: the type is the same `Pick`.
- `Prisma` stays a value import only in a file that still uses it as a value; the others get it as
  `import type` (`pnpm lint:fix` orders the imports).

## 3. Intersections

- `TaskSnapshot` becomes
  `interface TaskSnapshot extends Omit<TaskSnapshotSource, 'dueDate' | 'labels'> { … }`.
- `TaskEventChange` is a union (inferred from a zod discriminated union), so `extends` is
  impossible: `interface TaskEventTarget { taskId; actorId }` and
  `type TaskEventInput = TaskEventChange & TaskEventTarget`.
- `tests/support`: `StoredTaskEvent` the same way (`StoredTaskEventBase` + `&`); the `createMany`
  argument `Omit<Args, 'data'> & { data?: Row[] }` of the fake client becomes
  `interface CreateManyArgs extends Omit<Args, 'data'>` in the support `types.ts`.

## 4. `satisfies`

`usable(token)` of `PasswordResetService` becomes
`toUsableLinkWhere(token): Prisma.PasswordResetLinkWhereInput`; `toActiveInviteWhere` gets the
return type `Prisma.InviteWhereInput`. The `satisfies` goes.

## 5. Docs

`ai/rules/style.md`: the TypeScript section gets a bullet on parameters (one field may be
destructured, two or more go to the first line of the body; callbacks keep the destructuring), a
bullet on the client type (`DbClient<…>`, never a `Pick` of the transaction client in a signature),
and the sentence about `&` says `extends` first, and `&` with a named interface when the left side
is a union. The file is over its limit of about 150 lines already: MY-632 splits it into a folder by
topic, so nothing is cut here. No map names these things, so no map changes.

## 6. Verification

- The six checks of `AGENTS.md` (format:check, lint, lint:css, build, typecheck, test); every test
  unchanged.
- The scan again: no function, method or handler with two or more destructured fields in a
  parameter; `grep` for `Pick<Prisma.TransactionClient` finds only the definition; `grep` for `& {`
  and `satisfies` finds nothing outside `generated/`.
- Manual API check on its own server (port 3620) and its own throwaway Postgres and Redis (15620,
  16620): register, login, change password, an audit list, a project, a task create / update / move,
  comments, the feed, an invite, a member list, with error cases (validation, wrong credentials, not
  found); responses compared in shape with the routes of `main`'s behavior (same codes and bodies).

## 7. Commits

1. `docs:` this plan.
2. `refactor:` the `DbClient` type and its use (section 2) with the intersections and `satisfies`
   (sections 3 and 4).
3. `refactor:` the parameters of `apps/api/src` (section 1).
4. `refactor:` the parameters of `apps/api/tests/support`.
5. `docs:` the rules in `style.md` (section 5).

## 8. Out of scope

`apps/web`, the packages, ternaries and expressions in `return` (the next issue), the tests outside
`tests/support`, the generated Prisma client.
