# API: unload `tracker/tasks`

**Goal:** MY-769. `tracker/tasks` is the core of the tracker domain and stays in place; it is
unloaded from inside. Behavior does not change: a refactor, every endpoint answers as before, the
tests move and split with their code. No spec: nothing observable changes.

## Why

The files over the ~300 lines of `ai/rules/style/files-and-names.md`: `tasks.repository.ts` (459),
`tasks.utils.ts` (402), `tasks.service.ts` (361), `tasks-read.service.ts` (333). `tasks.utils.ts`
holds five themes, `tasks.constants.ts` mixes its groups, three copies of `toTaskWithWatch(...)` and
two of `toTask(...)` sit in the read service, the stats service has a hand-written Prisma shape for
every group-by.

## Decisions of the author (2026-12-20, from the task)

No open questions; the utils split follows «Что сделать». The rest is the plan's call, listed under
"Deviations" so the review sees it.

## Steps (one `refactor:` commit each, tests green after each)

1. **Utils by meaning.** `tasks.utils.ts` keeps the response mappers, the task key and ids
   (`toTask`, `toTaskWithWatch`, `toLabelIds`, `toTaskKey`, `parseTaskKey`, `toSpentByTask`,
   `toParentIds`). `tasks-access.utils.ts`: `canMoveTask`, `canUpdateTask`, `canDeleteTask`.
   `tasks-move.utils.ts`: `rankAt`, `slotOf`, `planTaskMove`. `tasks-write.utils.ts`:
   `toUpdateClosedAt`, `toPoints`, `toParentId`, `toDueDate`. `tasks-where.utils.ts`: the former
   `tasks-list.utils.ts` plus `toSprintTasksWhere` and `toOlderThan` (with a return type
   `Prisma.TaskWhereInput`), and the new `toOpenOrClosedSinceWhere` that replaces two copies in the
   repository. `toTaskSnapshot`, `toTaskChanges` and their types (`TaskSnapshot`,
   `TaskSnapshotSource`) move to `history/task-history.utils.ts` and
   `history/task-history.types.ts`. `toTrashListWhere` goes with the trash (step 2). The specs split
   the same way (`tasks.utils.spec`, `tasks-access.utils.spec`, `tasks-move.utils.spec`,
   `tasks-write.utils.spec`, `task-history.utils.spec`, `tasks-list.utils.spec` renamed to
   `tasks-where.utils.spec`).
2. **The trash repository.** The 8 trash queries (`updateRestored`, `updateSubtasksRestored`,
   `deleteTrashed`, `deleteAllTrashed`, `selectTrashedPage`, `countTrashed`,
   `selectTrashedSubtaskCounts`, `selectTrashedAccessByNumber`) move to
   `trash/task-trash.repository.ts` (`TaskTrashRepository`, a provider of `TasksModule`, not
   exported, like `cascade` and `purge`). Their constants (`TASK_RESTORATION`, `TRASH_ORDER`,
   `TRASHED_*_SELECT`, the two trash messages), row types and `toTrashListWhere` move into `trash/`.
   `TRASHED_TASK` (`{ deletedAt: { not: null } }`) replaces the 5 literals; it sits next to
   `ACTIVE_TASK` in `active/` because `cascade` uses it too and must not import the trash folder
   (its index loads the service and controller).
3. **Reports.** `TasksStatsService` becomes `TaskReportsService` in the folder `reports/`
   (`task-reports.service.ts`, `task-reports.repository.ts`, `task-reports.utils.ts`, an `index.ts`;
   a part with providers of its own is a folder, like `trash/`) and takes `findChartTasks`,
   `findSprintReportTasks`, `findReportTasks`, `findSubtaskLinks` from `TasksReadService`; their
   callers (`sprint-charts`, `time-report`, `project-analytics`) switch to it. The group-by methods
   get return types: the repository returns the mapped rows (`TaskStatusCount`, `TaskPriorityCount`,
   `TaskSubtaskCountRow`, `TaskAssigneeCountRow`, `TaskAssigneeOpenRow`), so `GroupCount`,
   `EstimateSum`, `AssigneeCountGroup`, `AssigneeEstimateGroup` (Prisma shapes written by hand) are
   gone. In `TasksReadService` the three `toTaskWithWatch(...)` and the two `toTask(...)` calls
   become private helpers.
4. **Constants.** `tasks.constants.ts` in the group order of the rule (messages, scalars and limits,
   options, roles, selects, orders). `DAYS_IN_WEEK` is dropped for the existing `DAYS_PER_WEEK`;
   `SUNDAY` and `MONDAY_OFFSET_OF_SUNDAY` go to `shared/constants/time.constants.ts` and
   `project-analytics` (a duplicate `6` as `MONDAY_OFFSET`) uses the shared one.
5. **Size.** What is still over ~300 after 1 to 4 (see "Deviations"): the repository and
   `tasks.service.ts`.

## Deviations from the task text

- **A second repository, `reports/task-reports.repository.ts`.** Steps 1 to 4 leave
  `tasks.repository.ts` near 330 lines (the trash queries take about 110, the imports 15). The
  queries of the reports (`selectChartRowsInSprint`, `selectReportRowsInSprint`, `selectReportRows`
  and the six `count*` group-bys) move to `TaskReportsRepository` next to their only user,
  `TaskReportsService`. The repository keeps the queries of the task itself. Decision
  `repository-per-module-and-method-names-by-layer` allows leaf repositories (`access`, `cascade`,
  `purge`, `trash`): this one is a read-only leaf of the same kind in `reports/`, not a repository
  per model; it is a provider of `TasksModule` and not exported from `tasks/index.ts`.
- **`TasksService.remove` moves to `TaskTrashService.trash`.** `tasks.service.ts` is 361 lines;
  putting a task into the trash is the trash scenario (two scenarios, two methods; the restore and
  the purge already live there). The route stays `DELETE tasks/:number` in `TasksController`, which
  calls `TaskTrashService`.
- **Group-by types are the mapped rows, not a type read from the query:** a method that returns a
  typed row needs no hand-written Prisma shape, and the mapping already lives in the repository for
  `selectTrashedSubtaskCounts`.
- `MONDAY_OFFSET` of `project-analytics` is replaced: a file outside `tasks`, but it imports from
  `tasks` and holds the same constant.

## Docs (one `docs:` commit, last)

`ai/map/api/folders/tracker.md` (reports, trash repository, the `active/` row),
`ai/map/api/models.md` (the `task` row: `trash`, `reports`), `ai/skills/self-review.md` (a file over
~300 lines splits by scenario, utils by meaning), this plan's line in `plans/README.md`.

## Verification

Before: unit, e2e and integration of the API green on the branch point. After each step the API
package `typecheck`, `lint` of the touched files and the unit and e2e specs of `tracker/tasks`. At
the end: the integration suite on its own Postgres, the touched endpoints called with curl (list,
read, create, update, move, delete, trash list, restore, purge, reports and charts; validation, 401,
404, a stranger's record), `pnpm verify` once, last.
