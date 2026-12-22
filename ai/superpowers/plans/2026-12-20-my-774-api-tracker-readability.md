# API: readability of the tracker

**Goal:** MY-774. The list of the task (projects, statuses, sprints, search, reports, trash) is
fixed without changing behavior. No spec: no route, shape or error changes. The tests that exist
stay green; a test is written first only for a new function (`toSprintTimelines`,
`toSampleTaskRequest`, `withReferences`, `toUniqueIds`) and for the new service of a split.

## Author's answers

None needed. Two calls are the plan's own, below.

## What is already gone on `main` (dropped)

- `statuses.service.ts:258` `(await a) ?? (await b)`: only the one in `findNewTaskStatus` is left.
- `tasks.types.ts:92` `TaskSnapshot`: it moved to `tasks/history/task-history.types.ts` (MY-769),
  the `Omit` of a `Pick` is still there, so the item stays.
- `task-timers.service.ts` (302 lines, all of `tasks/timer/`): MY-773. `tasks/cascade/`: MY-772.
- `tasks-list.utils:45` and `tasks-stats.utils:18` are now `tasks-where.utils` (`toPagination`) and
  `reports/task-reports.utils` (`toAssigneeLoads`).
- `time-report.service.ts:199-207` and `sample-project.service.ts:56-57` are as the task says;
  `sample-project.service.ts:156-169` is now `addTasks`; `setArchived` is at
  `projects.service.ts:259`.

## Decisions of the plan

1. **Split by scenario** (`ai/rules/architecture/api.md`, "a service that outgrows about 300
   lines"). A moved scenario keeps the e2e and integration tests it had (no unit test covered these
   methods); a shared helper stays once with the owner, public, and the new service calls it:
   - `ProjectsService` (368): `ProjectsArchiveService` takes `archive` / `restore` (the two
     scenarios of `setArchived` become two public methods over the private `present`, `record` and
     `announce`), closing the timers on archive. It calls `ProjectsService.markSaved` (made public:
     the owner of the saved mark of a project). `ProjectsService` keeps reading, create, change,
     remove, counters (about 275).
   - `StatusesService` (372): `StatusesRemovalService` takes `remove` with the move target and the
     task move (the only scenario with its own checks); `assertRequiredStatuses` becomes public on
     `StatusesService` because `change` needs it too. `StatusesService` is about 270.
   - `SprintsService` (373): `SprintsLifecycleService` takes `start` and `complete` and the
     move-target check; `findInState` and `findWritableProjectId` become public on `SprintsService`.
     About 265 left.
   - Why these cuts: each moved piece is a scenario that has a method set of its own (a transaction
     with the project lock, its own events), the cut leaves the cross-module readers (`find*`,
     `hasActive`, `assertAssignable`) where every caller already imports them, and no caller outside
     the module changes. Files are flat in the module folder (`projects-archive.service.ts`, like
     `tasks-move.service.ts`).
2. **"Without null and duplicates" helper** (`toUniqueIds`): in `apps/api/src/shared/utils/` only if
   two areas use it. The first user is `task-feed.utils`; none else in the code of this task, so it
   lives in `tasks/feed/task-feed.utils.ts` as a private function. Nothing goes to `shared/`.
3. **`UsersService.findLanguage`** returns `Language` with `DEFAULT_LANGUAGE` as the fallback, once;
   `ProjectsService.findLanguage` and the `??` in the sample service go. Only `users.service.ts`
   changes (MY-772 edits `users.utils`).

## Steps (one `refactor:` commit each, tests with the code, no `ai/` file in them)

1. This plan, one commit.
2. `toSprintTimelines(tasks, events)` in `time-report.utils` with `Map.groupBy` once; the service
   uses it.
3. Guards instead of `(await a) ?? (await b)` in `findNewTaskStatus`; `UsersService.findLanguage`
   with the fallback; `ProjectsService.findLanguage` removed.
4. `toSampleTaskRequest(spec, ids)` in `sample-project.utils`, `SAMPLE_OPEN_STATUS`.
5. `withReferences`, `toUniqueIds`, `NO_REFERENCES` in constants; `collectReferences` over the five
   keys; the `?? ''` map key behind one lookup function; `TaskSnapshotFields = Pick<TaskRow, …>` and
   two interfaces from it.
6. The purge loop as a `while` over a `hasMore` flag (ESLint rejects `while (true)`); `lock` into
   `projects.sql.ts`; `ACTIVE_TASK` in `projects.constants`; `NO_PAGINATION`, `NO_SEARCH_RESULTS`;
   `loadOf` out of `toAssigneeLoads`; `HEADLINE_MATCH_START` / `HEADLINE_MATCH_END`; `SearchTaskKey`
   replaced by `TaskKeyParts`; the sprint date-order message a constant; ternaries in arguments
   (`sprints.service`, `labels.service`) behind named functions; `toOlderThan` spread built by a
   function; `return undefined` and a ternary between two returns (`board.service`,
   `task-links.utils`).
7. `return { x: await … }` computed into a `const` first (`projects.service`, `tasks.service`,
   `tasks-move.service`, `task-trash.service`).
8. The three splits of decision 1, one commit each.
9. One `docs:` commit: `ai/map/api/folders/tracker.md`, `ai/skills/self-review.md` (no `filter` /
   `find` inside a `map` over another collection: group first; no `(await a) ?? (await b)`),
   `ai/rules/style/general.md` (the `while` over a flag; no `(await a) ?? (await b)`), the plans
   index.

## Verification

Between commits `pnpm --filter @atrium/api typecheck` and `test` of what is touched; at the end
`pnpm verify` once, the integration suite on `atrium-pg-774`, and every touched endpoint by curl
with its errors (validation, 401, 404, another user's record).
