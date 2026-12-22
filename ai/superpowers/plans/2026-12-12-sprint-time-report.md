# Time report by sprint and by period

**Goal:** MY-534: the two endpoints of `../specs/2026-12-12-sprint-time-report.md`.

**Decisions:** `model-owner-services`, `api-subfeatures-in-the-parent-folder`,
`time-is-kept-per-person-by-client-day`, `sprints-inside-the-project`,
`task-history-apart-from-audit`, `zod-schemas-in-shared-package`.

## The author's answers (2026-12-12, final)

- An entry counts in a sprint by the `sprint_changed` history: on the entry's day its top-level task
  was in the sprint, and the day is within the sprint's dates.
- The time of subtasks goes into the row of the top-level task, as in the analytics.
- `member` and guest see the whole tasks table; in the breakdown by person only their own row and
  the team total. `owner` and `admin` see everyone.
- Paths as above; `from` and `to` required, at most 366 days; `?tz=` as in the analytics for the
  sprint report (the author later dropped it from the period report, see below).
- A running timer is not in the report, only saved entries.

## The author's answers to the questions of the first run (2026-12-12, final)

- The estimate of a row is the estimate of the top-level task itself; the estimates of subtasks are
  not summed.
- A task that lived in two sprints shows its whole estimate in both.
- A sprint report lists a task with counted time, or one that was in the sprint on the last day of
  the period.
- An entry on the day of a move counts for the new sprint (the state at the end of the day, as in
  the burndown).
- The period endpoint has no `tz`: it has no effect, the days of entries are calendar days.
  `period.timeZone` is nullable and `null` in the period report; the sprint report returns its `tz`.
- The path parameter of the sprint stays `:id`, as in the burndown.

## Choices made in this plan

- **Where it lives:** a sub-feature `projects/time-report` with its own `TimeReportModule`, like
  `projects/analytics`: one controller on `workspaces/:slug/projects/:key` with both routes (the
  sprint route reuses `SprintParamsDto`).
- **No raw SQL, no migration.** The sums are `groupBy` queries of the owner service
  (`TimeEntriesService`), the sprint of a task on a day is read from its events in memory, as the
  burndown does. A sprint has tens of tasks; the period report groups in the database by task and
  author, so a year of entries is a few thousand rows at most.
- **Owners get read methods:** `TimeEntriesService.sumByTaskAndAuthor` (project and period) and
  `sumByTaskAuthorDay` (task ids and period); `TasksReadService.findSprintReportTasks`,
  `findReportTasks` (tasks and the parents of subtasks among them) and `findSubtaskLinks` (also used
  by `findSpent`); `UsersService.findSummariesByIds` names the authors.
- **The sprint of a task on a day** reuses the burndown's rules: `SprintChartsModule` exports
  `toChartEvents`, `toCompletionMatcher` and `toCutoff`, so the completion move and the day of an
  event are not written twice. The state before the first `sprint_changed` event is its `before`;
  without events, the sprint of the task now.
- **Subtask parent:** the parent now (`parent_changed` is not replayed): the history of a sprint
  reads only top-level tasks.
- **Access to people:** `WORKSPACE_EDITOR_ROLES` (`owner`, `admin`) of `workspaces/access` decide
  who sees all rows.
- **Limits:** the 366 days of the period is `TIME_REPORT_DAYS_MAX` in `packages/shared`, checked by
  the query schema.
- **No `tz` in the period report:** the days of entries are dates the client named;
  `period.timeZone` is `null` there.
- **Errors:** `400` through the shared schemas, `404` from `ProjectAccessService.findVisible` and
  the sprint lookup, `409` `SPRINT_STATE` for a planned sprint (the burndown's answer); no new error
  code.

## Tasks (commits)

1. `docs:` spec and plan (this commit).
2. `feat:` shared schemas of the query and the report, with their spec.
3. `feat:` owner read methods of time entries, tasks and the burndown rules the report needs, with
   unit tests.
4. `feat:` the report builders (pure functions), with unit tests.
5. `feat:` the module, the two routes and OpenAPI, with e2e tests: sums by person and team, rows by
   role, a task moved between sprints, a period without sprints, `404` isolation, validation.
6. `docs:` map, README, models.

## Verification

The checks of `AGENTS.md`, and the two endpoints by curl against an own server and database: happy
paths, `400`, `401`, `404` (another workspace, another project, a foreign sprint), `409`, an admin
and a member.
