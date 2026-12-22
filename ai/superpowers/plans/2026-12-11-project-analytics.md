# Project analytics summary

**Goal:** MY-624: `GET .../projects/:key/analytics`. Behavior is in
`../specs/2026-12-11-project-analytics.md`.

**Decisions:** `model-owner-services`, `api-subfeatures-in-the-parent-folder`,
`task-history-apart-from-audit`, `time-is-kept-per-person-by-client-day`,
`statuses-with-categories`, `sprints-inside-the-project`, `zod-schemas-in-shared-package`.

## The author's answers (2026-12-11, final)

- Cycle time: from the first entry into the `started` category to the last entry into `done`; rework
  after a return from `done` is inside the cycle; average and median.
- Period: `?weeks=` 1 to 26, default 8; weeks start on Monday in the zone of `tz` (IANA, sent by the
  browser), `UTC` without it; an invalid `tz` is a validation error.
- Path and indexes were left to this plan; velocity and burndown come from the sprint charts service
  and the time totals from the time entries owner service, nothing is recomputed and no foreign
  table is queried.

## Choices made in this plan

- **Path:** `GET /workspaces/:slug/projects/:key/analytics`, as the issue proposed.
- **Where it lives.** A sub-feature `projects/analytics` with its own `ProjectAnalyticsModule`, like
  `sprints/charts`: it imports `TasksModule`, which imports `ProjectsModule`, so it cannot live
  inside `ProjectsModule`. The index of `projects` does not re-export it; `TrackerModule` imports it
  by its own path. The workload by person (MY-625) adds to it.
- **Owners get read methods, the analytics service owns no query.** `TasksStatsService` (new, in
  `tasks`, exported): task counts by status, by priority and the overdue count.
  `TaskHistoryService`: the completions by week and the cycle times, raw SQL (see below).
  `TimeEntriesService.sumByProject`. `StatusesService.findAll` gives the category of each status id
  and the ids of the `done` statuses. `SprintsService.findActive`. `SprintChartsService` (exported
  from its module) gets `velocityOf(projectId)` and `burndownOf(projectId, sprint, timeZone)`, which
  its two routes now call too.
- **Counts by category.** `groupBy` `statusId` in the database, then the statuses of the project map
  the ids to categories in the service: Prisma cannot group by a relation field, and it keeps
  `status` out of the task query.
- **Completions and cycle time are two raw SQL aggregates** in `TaskHistoryService` (Prisma cannot
  read inside the JSON `before`/`after`, nor take a median). One CTE per task, from `tasks` (the
  relation of an event, for the project and `created_at`) left joined to its `status_changed`
  events; only top-level tasks (`parent_id IS NULL`) are taken, as in the velocity; a done task's
  completion is its last move into `done`, else its `closed_at`, else `created_at`; the done tasks
  are picked with `status_id = ANY(ids of the done statuses)`, passed in by the caller, so
  `statuses` is not read in SQL. The weekly query groups by
  `date_trunc('week', completed_at AT TIME ZONE tz)` (PostgreSQL weeks start on Monday); the cycle
  query returns the count, `AVG` and `percentile_cont(0.5)` of the seconds. Nothing is loaded into
  memory.
- **Entering a category** is an event whose `after.category` is it and `before.category` is another:
  a move between two `done` statuses is not a completion. The initial category of a task is the
  `before.category` of its first move, or its status now when it never moved; this is how a task
  created in `started` (or `done`) is handled.
- **Weeks and days** are built in the service with `Intl` (the helpers of the burndown, moved to
  `@shared/utils` in a first refactor commit): the Monday of the first week and today in `tz`; the
  zero-filled week list is made there and the SQL rows are put into it.
- **Time sum:** `date` between `from` and `to` (both days), `task.projectId` as a relation filter.
- **Overdue:** `dueDate < today` and `closedAt` null, the rule of the list filter, so the number
  agrees with the list. The issue says "not `done`"; a `canceled` task is not overdue either, and
  the filter already treats it so.
- **Indexes: none, no migration.** Counts are project-scoped (`tasks (project_id, rank)` serves the
  filter); events are read per task through `task_events (task_id, created_at, id)`; entries through
  `time_entries (task_id, date)`. A project has thousands of tasks, not millions: another index
  would only slow the writes. Revisit with a real plan of the query if a project grows.
- **Errors:** `400` through the shared query schema (`tz` reuses the schema of the burndown, now
  exported; `isTimeZone` takes IANA names only, because PostgreSQL reads `+02:00` as a POSIX zone
  with the sign flipped), `404` from `ProjectAccessService.findVisible`; no new code.
- **No `sprintsEnabled` check for reads** (as the sprint charts): `sprints` is `null` when they are
  off.

## Changes

- `packages/shared`: an `analytics` topic: query and response schemas, types, the constants
  (`ANALYTICS_WEEKS_MAX`, `_DEFAULT`); `timeZoneSchema` exported from `sprints/schemas`.
- `apps/api`: `projects/analytics`; the owners' read methods above; `SprintChartsService` split into
  by-project methods; the day helpers moved to `@shared/utils`; the fake Prisma `$queryRaw` already
  answers `[]`, the e2e queues rows for it.
- Docs: `README.md` (endpoint), `ai/map/api/folders.md` and `models.md` (the new folder, the new
  readers).

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `refactor:` the day helpers of the burndown move to `@shared/utils` (they had no unit test of
   their own: a small spec for them is added, green).
3. `feat:` the owners' read methods with their unit tests.
4. `feat:` the shared schemas and the pure helpers (weeks, counts, minutes).
5. `feat:` the service, the route, the e2e and integration tests.
6. `docs:` README and the map.

## Verification

The six checks, the integration test on `atrium-pg-my-624` (15124) and `atrium-redis-my-624`
(16124), and the Manual API check on port 3124: a project with a prepared history (tasks moved
through the categories, a reopened one, an overdue one, entries, a sprint), the numbers against a
hand count, another `tz`, `weeks=1`/`26`, and the errors (`weeks=0`, `weeks=27`, `tz=Nope/Zone`, no
token, a foreign workspace and project).
