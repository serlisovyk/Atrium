# Split the task service into reading and changing

**Goal:** MY-619: `tasks.service.ts` (665 lines, the largest file of the API) is split by scenario,
the «snapshots → changes → history» block is written once, and `update` takes `closedAt` from the
row read inside its transaction, as `move` does. Refactoring plus one small fix: routes, status
codes, bodies, socket events and the OpenAPI document do not change, so there is no spec. Sixth
issue of the stage «12. Порядок в API».

**Decisions:** `realtime-events-after-saving` (commit, then the event: the order stays),
`api-subfeatures-in-the-parent-folder` (a service of `board/` imports the feature's files
relatively), `model-owner-services`, `api-import-order-by-role` (`pnpm lint:fix`). **Rules:**
`architecture.md` (API layers, Data access), `testing.md`, `style.md`, `docs.md`. **Author's
answers** (the issue, «Решения автора», 2026-12-11): reading splits in two: the board goes to
`tasks/board/board.service.ts`, and the list, opening a task, `presentTask(s)` and `findProgress` go
to a second read service in `tasks/`; the `closedAt` discrepancy is shown by a unit test on the
calculation with an explicit `prior` and `task`, not by an integration race.

## 1. Target shape

| File                               | Class                   | Holds                                                                   |
| ---------------------------------- | ----------------------- | ----------------------------------------------------------------------- |
| `tasks/board/board.service.ts`     | `BoardService`          | `board` (the controller already lives in `board/`)                      |
| `tasks/tasks-read.service.ts`      | `TasksReadService`      | `list`, `open`, `findId`, `presentTask`, `presentTasks`, `findProgress` |
| `tasks/tasks.service.ts`           | `TasksService`          | `create`, `update`, `remove`                                            |
| `tasks/tasks-move.service.ts`      | `TasksMoveService`      | `move` (after the author's answer, section 5)                           |
| `tasks/tasks-events.service.ts`    | `TasksEventsService`    | `publishParents` (section 5)                                            |
| `tasks/tasks-relations.service.ts` | `TasksRelationsService` | the checks and writes of what a task points at (section 5)              |

- `TasksController` calls `TasksReadService` for `list` and `open`, `TasksService` for the rest,
  `TasksMoveService` for `move`; `BoardController` calls `BoardService`. Nothing else in the
  controllers changes.
- `findId` is a read, so it moves to `TasksReadService` with its unit spec; `TaskCommentsService`
  and `TaskFeedService` call it there. The index of `tasks/` exports `TasksReadService` instead of
  `TasksService` (`TasksService` has no outside caller left); `TasksModule` provides and exports the
  new services.
- `BoardService` and `TasksService` use `TasksReadService.presentTask(s)` to build the `Task` they
  return or publish.

## 2. The history block and the events

- One private method in `TasksService`,
  `recordChanges(transaction, { taskId, actorId, prior, priorCategory, updated, category })`:
  `toTaskChanges(toTaskSnapshot(prior, …), toTaskSnapshot(updated, …))` and
  `taskHistoryService.record`. `update` and `move` call it; the block exists once.
- One private `publishParents(key, projectId, parentIds)` replaces the loop in `update` and the
  single calls in `create`, `move` and `remove`: it skips empty ids, so every mutation reads top to
  bottom as access check, transaction, present, publish.
- The order «transaction commits, then the event» does not change: every publish stays after the
  `$transaction` call.

## 3. The `closedAt` fix (test first)

- `update` read `task.closedAt` before the transaction (`findAccessRow`) while `move` reads
  `prior.closedAt` inside it. Two simultaneous status changes can make `update` keep a stale value.
- A pure function in `tasks.utils.ts`, `toUpdateClosedAt(statusId, category, prior, now)`:
  `undefined` (the column is not touched) when the request has no `statusId`, otherwise
  `toClosedAt(category, prior.closedAt, now)`. Its unit test
  (`tests/unit/tracker/tasks/tasks.utils.spec.ts`) builds a stale `task` (`closedAt: null`, as read
  before the transaction) and a `prior` that another request closed (`closedAt` set) and expects the
  value of `prior`, a closed task moved to another done status keeps its time, and no `statusId`
  gives `undefined`. It is written and seen failing first (the function does not exist), then
  committed with the code and `update` using it.
- `closedAt` leaves `TASK_ACCESS_SELECT` if nothing else reads it (`canUpdateTask`, `canMoveTask`,
  `canDeleteTask`).

## 4. Size

The orientation is about 300 lines per file (the issue). By line count the current file is: reads
130, the checks and writes of related things (`findStatusCategory`, `replaceLabels`,
`findNewTaskStatus`, `assertAssignee`, `assertParent`) 104, the rest (header, `create`, `update`,
`move`, `remove`, `publishParent`, `findAccessRow`) 430. Splitting only the reads leaves about 500
lines. With the checks moved out as well and the history block and the publishing deduplicated,
`TasksService` comes to roughly 280 lines.

## 5. Author's answer (2026-12-11)

The related-thing helpers move to `TasksRelationsService` (`tasks/tasks-relations.service.ts`:
`findStatusCategory`, `findNewTaskStatus`, `replaceLabels`, `assertAssignee`, `assertParent`), each
keeping its transaction client parameter. `findId` in `TasksReadService` is accepted. Also moved for
the same reason: `findPrior` and `recordChanges` are private helpers of `TasksService`, and
`TaskHistoryRow` joins `tasks.types.ts`.

**Result of the first cut.** `TasksService` ended at 428 lines, not 280: `create`, `update`, `move`
and `remove` were 93, 86, 82 and 38 lines and the header 60.

**Author's answer (2026-12-11): «Вынести move».** `move` goes to `TasksMoveService`
(`tasks/tasks-move.service.ts`), and `POST :number/move` calls it. The helpers `update` and `move`
share each get one home: `findAccessRow` and `findPrior` (takes the transaction client) in
`TasksReadService`; `recordChanges` in `TaskHistoryService` (the owner of `taskEvent`; it takes the
client); `publishParents` in a new `TasksEventsService` (`tasks/tasks-events.service.ts`), because
it publishes events and fits neither the read service nor the history. Each new public method has a
unit spec (`tasks-read`, `task-history`, `tasks-events`). The order «commit, then the event» is
unchanged. After the cut `TasksService` is 270 lines and no file of `tasks/` except
`tasks.swagger.ts` is over 280.

## 6. Steps

1. This plan (no spec: nothing observable changes).
2. `fix:` the `closedAt` function and its test, `update` uses it.
3. `refactor:` one commit: `TasksReadService`, `BoardService`, `TasksRelationsService`,
   `recordChanges`, `findPrior` and `publishParents`; the controllers, the module, the index,
   `findId` callers and the `findId` spec follow.
4. `refactor:` `TasksMoveService`, `TasksEventsService`, `recordChanges` and the finders moved to
   their owners.
5. `docs:` `ai/rules/architecture.md` (a service that grows past about 300 lines splits by scenario,
   reading and changing, not by layer); `ai/map/api.md` (the board and read services, the relations
   service).

## Verification

- The whole suite of `AGENTS.md`; the integration tests (`test:integration`) against a throwaway
  PostgreSQL, the realtime-event tests included, green without changes to their expectations.
- `wc -l` on every file of `modules/tracker/tasks/` except `*.swagger.ts`: none longer than about
  300 lines.
- Manual API check on its own server and database: list (filters, a page), board, open, create,
  update (with a status change), move, delete, the subtask parent event; 401, 404, a foreign record,
  validation errors.
