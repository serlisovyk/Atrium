# API branches and expressions without ternaries

**Goal:** MY-621: the conditions and expressions of `apps/api/src` follow the rules of
`ai/rules/style.md` that the author's review of 2026-12-10 found broken: no ternary in a `return`,
no `await` inside a ternary, no conditional spread, nothing bigger than one call as the value of a
field of a returned object, no `.catch` at the end of a script. Last issue of the stage «12. Порядок
в API», after MY-620. A refactoring: routes, status codes, bodies, error codes, socket events and
the OpenAPI document do not change, so there is no spec.

**Decisions:** `api-import-order-by-role` and `api-import-order-utils-after-swagger`
(`pnpm lint:fix` orders the imports), `model-owner-services` (nothing moves between services).
**Rules:** `style.md` (General: early `return`, guard instead of a ternary of two returns, clean
`return`), `testing.md`, `docs.md`. **Author's answers** (the issue, «Решения автора», 2026-12-10):
a ternary in a `return` is not written, an `if (!…) return` guard and a plain `return` follow; a big
expression in a `return` goes to a variable next to it; `run().catch(...)` becomes `try` / `catch`
inside `run`.

## 1. Changes by place

| Place                                                                  | Now                                                                                            | After                                                                                                                                                  |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `realtime.gateway.ts` (`joinWorkspace`, `joinProject`)                 | `return isAllowed ? room : null`                                                               | `if (!isAllowed) return null`, then `return room`                                                                                                      |
| `realtime.utils.ts` `readProjectId`                                    | ternary in `return`                                                                            | guard, then `return`                                                                                                                                   |
| `task-feed.utils.ts` `compareNewestFirst`                              | `first.id < second.id ? 1 : -1`                                                                | `if (first.id < second.id) return 1`, `return -1`                                                                                                      |
| `task-feed.utils.ts` `collectReferences`, `referencesOfChange`         | `[...new Set(…)]` and `.filter(…)` as field values                                             | consts above the `return`                                                                                                                              |
| `tasks.utils.ts` `rankAt`, `slotOf`                                    | ternary in `return`                                                                            | guards                                                                                                                                                 |
| `tasks-list.utils.ts`                                                  | ternaries in `parseTaskNumber`, `toSearchWhere`, `toTaskListWhere`; the sum in `weekOf`        | guards; `const end` above the `return`                                                                                                                 |
| `tasks-read.service.ts` `list`                                         | `...(page === undefined ? {} : { skip, take })`                                                | `toPagination(page, pageSize)` in `tasks-list.utils.ts`, `...pagination` in the query                                                                  |
| `tasks-read.service.ts`, `board.service.ts`, `tasks-events.service.ts` | `{ tasks: await … }` fields                                                                    | `const tasks = await …` above the `return` / the call                                                                                                  |
| `statuses.service.ts` `remove`, `findMoveTarget`                       | ternary with `await`; the exception built next to a ternary                                    | `findMoveTarget` returns `null` without `moveTo`, asks `findOtherStatus` (a guard for `moveTo === id`) and throws «invalid `moveTo`» in one place      |
| `tasks.service.ts` `create`, `update`                                  | destructuring from a ternary with `await`; `statusId ? await … : …`                            | `TasksRelationsService.findInitialStatus`; private `findCategory` (guard on `statusId`)                                                                |
| `tasks-relations.service.ts` `assertParent`                            | ternary with `await` for the subtask count                                                     | private `countSubtasks` (guard on `taskId`)                                                                                                            |
| `members.service.ts` `changeRole`                                      | ternary with `await`                                                                           | private `clearGuestAssignee` (guard on the new role)                                                                                                   |
| `members.service.ts` `remove`                                          | one method for `DELETE members/me` and `DELETE members/:userId` with a nested `if` / `else if` | `leave` and `remove`; the shared transaction, assignee clearing, audit and access revoking in a private `deleteMembership(removal: MembershipRemoval)` |
| `audit.utils.ts`                                                       | `targetId ? (accounts.get(targetId) ?? null) : null`                                           | `findAccount(accounts, accountId)` with a guard, for `actor` and `target`                                                                              |
| `scripts/admin-reset-link.ts`                                          | `run().catch(...)` at the end                                                                  | `try` / `catch` / `finally` inside `run`, `void run()`; exit code `1` and the message stay                                                             |
| `common/redis/redis.constants.ts`                                      | three constants without blank lines                                                            | a blank line between declarations                                                                                                                      |

- Left as they are, by the issue: a short two-value ternary in an assignment
  (`const type = isArchived ? A : B`), a ternary or a call as an argument of a call, and
  `?.toISOString() ?? null` or `map.get(id) ?? null` as a field value (one call with a fallback).
- The whole of `apps/api/src` is walked, not only the examples (item 10): `grep` for
  `return … ? … : `, for `? await` / `: await`, and a scan of the fields of every returned object.

## 2. Members: `leave` and `remove`

- The controller calls `leave(context, user.id)` for `DELETE members/me`, and for
  `DELETE members/:userId` it calls `remove`, except that an own id is still a leave:
  `userId === user.id` goes to `leave`, as the existing e2e tests of `remove.e2e.spec.ts` expect
  (`409 OWNER_CANNOT_LEAVE` to the owner, `204` and `MEMBER_LEFT` to the others). Without that guard
  an own-id request of a member would answer `403` from `canRemoveMember`.
- `leave`: the owner gets `409 OWNER_CANNOT_LEAVE`; the audit type is `MEMBER_LEFT`, the actor is
  the member. `remove`: `canRemoveMember` or `403`; the type is `MEMBER_REMOVED`. Both: `404` when
  the member vanished between the check and the write, the realtime resync, the access revoking.

## 3. How it is verified

- Every rewritten branch is covered by an existing test (unit, e2e on the fake Prisma, integration);
  where there is none, the test is written first and seen failing against an inverted condition, and
  committed with the code. The existing expectations are not changed.
- `toPagination` and `parseTaskNumber` get a unit spec if the existing tests do not reach them.
- The Done greps of the issue come back empty; the six checks of `AGENTS.md`; the integration suite
  twice on throwaway containers; a manual API check on its own port, the error cases included;
  `/openapi.json` compared byte for byte with a build of `main`.
