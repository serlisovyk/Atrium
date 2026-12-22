# No queries in a loop: «Мої задачі», rank renumbering, notification collapse, timers

**Goal:** MY-737. `ai/rules/database.md` (Queries): no query inside a loop or a `map`. The MY-727
audit found five places. After this change the number of queries of each no longer grows with the
number of projects, rows, groups or timers. Answers, order, ranks and counters stay the same, so
there is no spec and no migration. Rules: `ai/rules/database.md`, `ai/rules/architecture/api.md`
(Data access, raw SQL in `<name>.sql.ts`). No decision record is touched
(`soft-delete-with-an-explicit-filter` applies to the rank `UPDATE`: it keeps `deleted_at IS NULL`).

## Changes

1. **«Мої задачі»** (`my-tasks.service.ts`):
   `TasksRepository.findAssignedInProjects(projectIds, userId, closedSince)` replaces
   `findAssignedInProject`: one `projectId in (...)` query with `MY_TASK_SELECT` = `TASK_SELECT` +
   `projectId` (needed to find the key of a row). `TasksReadService.presentTasks` keeps its
   signature for the board and gets a sibling `presentTasksOfProjects(keyByProjectId, rows)`; both
   call one private core, so progress, spent and blocked are read once for all rows.
2. **Rank renumbering** (`tasks-move.service.ts`, `statuses.service.ts`): one
   `UPDATE <table> SET rank = v.rank FROM (VALUES (id, rank), …) AS v(id, rank) WHERE … AND project_id = …`
   per move, inside the move's transaction (the project lock is already taken). A shared fragment
   `toRankValues(renumbered)` lives in `src/shared/sql/rank.sql.ts` (raw SQL stays in `*.sql.ts`
   files, exported through `shared/sql/index.ts`; its `RankedId` type in `rank.types.ts`); the full
   statements are `tasks.sql.ts` (`updateTaskRanks`, keeps `deleted_at IS NULL`) and
   `statuses.sql.ts` (`updateStatusRanks`) next to their repositories: `TasksRepository.setRanks`,
   `StatusesRepository.setRanks` replace `setRank` / the renumbering use of `updateRank` (which
   stays for the moved status itself). An empty `renumbered` runs no query.
3. **Notification collapse** (`notifications.service.ts` `write`): one `findUnreadOfTargets` for all
   groups (`OR` of `(type, taskId, userId in …)`), then one
   `UPDATE notifications … FROM (VALUES (id, actor_id, data)) … WHERE read_at IS NULL RETURNING id`
   (`notifications.sql.ts`, `collapseUnread`) for all rows to collapse. A row that came back is
   collapsed; one that did not (read in the meantime) goes on to `createManyAndReturn`, as
   `collapseInto` returning `false` does today. Result: 3 queries per `write` whatever the groups.
4. **Timers**: see the open point below. In any case `closeRows` (used inside the caller's
   transaction by project, task, member and guest removal) becomes a batch:
   `DELETE FROM task_timers WHERE id = ANY(…) RETURNING id` (`task-timers.sql.ts`, `deleteTimers`)
   and one `TimeEntriesRepository.createManyAndReturn` (`TimeEntriesService.createMany`), instead of
   delete + insert per timer. `close` (one timer) stays for `stop` and `startOnce`.
5. **Tests first**, seen red against the parent commit, committed with their code:
   - integration (real PostgreSQL): a query counter over the pg adapter's `query` events or a spy on
     `PrismaService` (decided when writing the helper in `tests/support/`), asserting that the
     number of queries of `GET my tasks`, a task move, a status move, `write` of notifications and
     `closeRows` is the same for 1 and for N projects / rows / groups / timers;
   - the existing e2e and integration suites prove the answers are unchanged; added cases: order of
     the «Мої задачі», ranks after a move that renumbers many rows (tasks and statuses), counters of
     collapsed notifications across several groups, a collapsed row read in between, time entries of
     several closed timers, a timer shorter than a minute without an entry.
   - SQL builders get unit tests where they are pure (`toRankValues`).

## Decision on `stopForgotten` (item 4)

The author accepted the recommendation below (2026-12-19, «Решения автора» of the task): one
transaction per timer stays as a named exception, `closeRows` is batched.

Today each forgotten timer is closed in its own transaction and the stops are announced in
`finally`.

**Recommendation: keep one transaction per timer, as the named exception to the rule.**

- The job is a periodic sweep: its point is that one bad timer (a task trashed or deleted between
  the read and the insert, a unique or foreign-key error of the time entry) must not roll back or
  block the others. In one transaction a single poison row would fail the whole sweep every run, and
  no forgotten timer would ever close.
- The queries of the sweep are bounded by the forgotten timers of one run, not by user input or a
  request: it is a background job, not an endpoint answering a person, so the cost of the loop is
  small and spread.
- The exception is written in the rule itself, one sentence in `ai/rules/database.md` that names
  `stopForgotten`; the code carries no comment.

**Alternative (reworked):** close the timers in chunks of a named size, one transaction per chunk,
using the same batch as `closeRows`, and on a chunk's failure fall back to one timer at a time.
Queries per sweep would be about `3 × chunks`. It keeps the isolation but adds the fallback path and
its tests for a job that runs rarely; I consider it excess (`ai/rules/scope.md`).

With this decision, item 4 of the task reduces to `closeRows` (line 218), and `stopForgotten` keeps
its loop. If the author prefers the alternative, the batch `close` helpers of item 4 are reused as
they are.

## Commits

1. `perf: tasks of «Мої задачі» are read and presented once for all projects`
2. `perf: ranks are renumbered by one statement` (tasks and statuses, with the shared fragment)
3. `perf: unread notifications are collapsed by one statement`
4. `perf: timers closed together are deleted and their time entries created in batches`
5. `docs:` the map and the rules the change made wrong (checked at the end; the `database.md`
   sentence about the sweep if the exception is kept).

## Verification

The six checks, the integration suite on own containers (Postgres 15750, Redis 16750), a curl round
on port 3750: my tasks (several projects, empty, 401), task move (reordering that renumbers, invalid
neighbour 422, foreign task 403/404, 401), status move (same, bad `afterId` 400, 404), notifications
(assign and comment twice on one task: counter 2; list, read, 404 of a foreign notification), timers
(start, stop, switch task, current, 401) and project deletion with a running timer.
