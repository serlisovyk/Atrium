# API: task edit conflict

**Goal:** MY-698. Two people edit the description of a task and the second silently overwrites the
first. The update takes an optional `expectedUpdatedAt`; a stale one gives `409 TASK_EDIT_CONFLICT`
with the current task. The web part is MY-701. Spec:
`ai/superpowers/specs/2026-12-21-my-698-api-task-edit-conflict.md`.

## Author's answers (2026-12-21), final

- The server checks the version whenever the body carries `expectedUpdatedAt`, whatever fields
  change; the client decides when to send it. Without it the last write wins, as now.
- The comparison is against the existing `updatedAt` (`Timestamptz(3)`, milliseconds): no `version`
  column, no migration. The write is one conditional update by `id` and `updatedAt` through the task
  repository inside `runTransaction`, not read, compare, write.
- False conflicts from moves, subtasks and links are accepted.
- Error code `TASK_EDIT_CONFLICT`, `409`, the current task in the body, text in `uk` and `en` by
  code (`ai/decisions/2026-12-05-errors-translated-by-code.md`). No history entry and no realtime
  event on `409`.

## Design

- `packages/shared`: `expectedUpdatedAt` in `updateTaskRequestSchema`; the «at least one field»
  refine ignores it. `ERROR_CODE.TASK_EDIT_CONFLICT`, the key in both web locales and the form error
  kind map (`ai/rules/i18n.md`).
- `TasksRepository.updateIfCurrent(taskId, projectId, expectedUpdatedAt)`: one `updateMany` where
  `id`, `projectId`, the active filter and `updatedAt = expected`, setting `updatedAt` to now; it
  returns whether a row matched. It is the first write of the transaction: Postgres takes the row
  lock, a concurrent update waits and then fails the condition, so two requests with the same
  version never both win (read committed re-checks the `WHERE`).
- `TasksEditConflictService.claim(...)` (new file, `TasksService` is near its 300-line limit): when
  `expectedUpdatedAt` is present it calls the repository; on no match it reads the current task in
  the same transaction (nothing written yet: no labels, no history), presents it with the caller's
  watch state and throws
  `ConflictException({ message, code: TASK_EDIT_CONFLICT, details: { task } })`; the transaction
  rolls back. A task that vanished meanwhile is `404`.
- `TasksService.change` strips `expectedUpdatedAt` from the body before the guest check and the
  field spread, and claims first in the transaction; the rest of the flow is unchanged, so the final
  write moves `updatedAt` again.
- No history, no bus event and no notification on `409`: they run after the transaction.
- The swagger of the route adds `409` (also `PROJECT_ARCHIVED`).

## Steps

1. Shared: schema spec, schema, error code (red then green), `pnpm --filter @atrium/shared build`;
   web locales and the error kind map with their spec.
2. API e2e (fake Prisma) in `tests/e2e/tracker/tasks/update/edit-conflict.e2e.spec.ts`: right
   version `200` and new `updatedAt`; stale `409` with the current task and nothing written, no
   history row, no bus event; no version `200`; another workspace's task `404`; version alone `400`;
   guest status-only with a version. Seen failing, then the repository, the service and the swagger
   in one commit.
3. Integration spec on PostgreSQL in
   `tests/integration/tracker/tasks/edit-conflict.integration.spec.ts`: two parallel `PATCH` with
   the same version, one `200` and one `409` with the first one's text kept; milliseconds round
   trip.
4. Docs (`docs:` commit): `ai/rules/architecture/api.md` (optimistic locking), a decision record,
   the maps, README indexes.
5. Checks: the manual API check on port 3698 with curl (400, 401, 404, 409, 200 without the
   version), the integration suite on `atrium-pg-698`, `pnpm verify`, the definition of done, the
   self-review.
