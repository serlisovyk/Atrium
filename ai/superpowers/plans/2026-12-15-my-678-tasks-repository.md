# Repositories in the tasks area

**Goal:** MY-678. Behavior does not change, so there is no spec: responses, error codes, isolation,
the order of every transaction and the sockets published after commit stay as they are. `apps/api`
only, `tracker/tasks` with its subfolders: the task services, `history`, `comments`, `cascade`,
`links`.

**Decisions:** `repository-per-model-access-leaf` (the template and the leaf exception),
`model-owner-services`, `transactions-through-run-transaction`, `leaf-access-services`,
`realtime-events-after-saving`. Playbook: `ai/skills/api-repository.md`.

## Author's answers (issue, 2026-12-15)

- The template is the one of MY-675 to MY-677: a repository file holds only its class and queries;
  the `*_SELECT` constants stay in `<module>.constants.ts`, the row and input types in
  `<module>.types.ts`.
- `tasks/cascade` gets its own `TaskCascadeRepository`, as the access leaves did: `cascade` still
  imports only `tasks/history`, no `forwardRef`, no dependency on the tasks module.
- The project lock (`FOR UPDATE`) and the writes stay in one service transaction
  (`TasksMoveService.move` opens `runTransaction`, calls `ProjectsService.lock`, reads the column,
  writes); ranks are computed in the service.
- One branch, commits by area. Size check: 68 queries in 15 files (`TasksService`,
  `TasksMoveService`, `TasksReadService`, `TasksRelationsService`, `TasksStatsService`,
  `TasksEventsService`, `BoardService`, `MyTasksService`, `TaskHistoryService`,
  `TaskCommentsService`, `TaskCascadeService`, `TaskLinksService`), against 65 queries in 31 files
  for the projects area, which went through as one review. No split.

## Choices made in this plan

- **One repository per model, none exported:** `TasksRepository` (`tracker/tasks`, used by the eight
  services of the module including `BoardService` and `MyTasksService`), `TaskEventsRepository`
  (`history`), `TaskCommentsRepository` (`comments`), `TaskCascadeRepository` (`cascade`, the bulk
  writes of `task`, the second writer of the model) and `TaskLinksRepository` (`links`). The last
  one is not named in the issue, but its done-when ("queries to Prisma only in `*.repository.ts` in
  `tracker/tasks` with subfolders") needs it, and `links` is nobody else's task.
- **Method names** say what the query means; a query used twice in a service is one method
  (`findReportRows` serves the tasks and their parents in `findReportTasks`; `setSprint` serves
  `moveOpenTasks` and `setSubtasksSprint` in cascade).
- **Where from a util is built inside the repository** (`toTaskListWhere`, `toOverdueWhere`,
  `toSprintWhere`, `toSprintTasksWhere`, `toVisibleProjectsWhere`, `toReadableWhere`,
  `toOlderThan`), from plain inputs, so a service never builds a query. The board filter list is
  built in `TasksRepository.findOnBoard` from `closedSince` and the sprint values.
- **Reads that the service reduces** (the sum of points, the done count, the set of blocked ids, the
  unique sprint task ids, the progress and load maps) return the rows or groups; the service sums
  and maps.
- **Writes keep their shape:** the one-time renumbering of a column is `setRank` (an `update`
  without a select), the moved task and the edited task both go through
  `update(taskId, projectId, changes)`; `deleteInProject` returns whether a row was deleted; a
  not-found error of a comment update passes through and `TaskCommentsService` catches it.
- **Types:** `NewTask`, `TaskChanges` (Prisma unchecked inputs, as the services build them today),
  the group rows of `groupBy` (`ParentCountGroup`, `StatusCountGroup`, `PriorityCountGroup`) join
  `tasks.types.ts`; `NewTaskLink` data joins `task-links.types.ts`.
- **Test setup:** a spec that builds a service from real providers next to the fake Prisma adds its
  repositories (and `TaskCascadeRepository` where `TaskCascadeService` is built). No test of a
  repository.
- **Docs:** the maps (`models.md`, `folders.md`), the playbook only if its wording is wrong after
  this, the index of the plans.

## Tasks (commits)

1. `docs:` this plan.
2. `refactor:` `TasksRepository`; the task services, the board and my tasks use it.
3. `refactor:` `TaskEventsRepository`; `TaskHistoryService` uses it.
4. `refactor:` `TaskCommentsRepository`; `TaskCommentsService` uses it.
5. `refactor:` `TaskCascadeRepository`; `TaskCascadeService` uses it.
6. `refactor:` `TaskLinksRepository`; `TaskLinksService` uses it.
7. `docs:` the maps and the index of the plans.

Every code commit builds, and the unit, e2e and integration tests pass before it.

## Verification

The six checks of `AGENTS.md`, the API integration suite on a throwaway Postgres, and a manual call
of every touched route against a server on its own port: create (with a parent, labels, a sprint),
update, move on the board inside a column and across columns, subtasks, task labels, history and the
feed, comments (create, edit, delete), links (create, a cycle, delete), the board, my tasks, delete;
error cases included (validation, 401, 404, a foreign workspace or project, a wrong neighbour).
