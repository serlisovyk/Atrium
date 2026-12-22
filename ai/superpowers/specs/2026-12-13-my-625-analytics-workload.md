# Workload by person in the project analytics

Spec for MY-625: a second read endpoint next to the summary (`project-analytics.md`) that says whose
the work of a project is. The screen is a later task (MY-626).

## Request

`GET /api/v1/workspaces/:slug/projects/:key/analytics/workload?weeks=8&tz=Europe/Kyiv`

`weeks` and `tz` are those of the summary, with the same defaults, limits and errors: the period is
the current week and the `weeks - 1` before it, weeks start on Monday in `tz`, and `period` is
answered the same way (`from`, `to`, `weeks`, `timeZone`).

## Response

`200` with `workload`:

- `period`: as in the summary.
- `people`: one row per person, each
  `{ userId, name, openTasks, openEstimateMinutes, overdueTasks, closedTasks, loggedMinutes }`.
  `name` is `null` for an account that no longer exists. Rows are sorted by `openTasks`, then
  `openEstimateMinutes`, both descending, then by `name`.
- `unassigned`: the row of the tasks without an assignee,
  `{ openTasks, openEstimateMinutes, overdueTasks, closedTasks }`. It is always there, zeros
  included, and has no `loggedMinutes`: time belongs to the person who logged it.

The numbers, every task of the project counted, subtasks included, as in the `tasks` block of the
summary:

- `openTasks`: assigned to the person and not closed (`closedAt` empty; `done` and `canceled` are
  closed).
- `openEstimateMinutes`: the sum of `estimateMinutes` of those tasks; a task without an estimate
  adds nothing.
- `overdueTasks`: open tasks due before today in `tz`, the rule of the `overdue` filter and of the
  summary.
- `closedTasks`: tasks of the person closed (`closedAt`) on a day of the period in `tz`, a task
  reopened and closed again counting once, by its last close.
- `loggedMinutes`: the time entries the person wrote on any task of the project on a day from `from`
  to `to`.

A person gets a row when they have at least one of: an open task, a task closed in the period,
logged time in the period. A person with none of them is not listed: the screen shows who is busy, a
member without work does not appear.

## Access

Only the `owner` and the `admin` of the workspace. A `member` or a `guest` gets `404`, the answer
for a hidden project, so the existence of the route says nothing. `401` without a token, `400` for a
bad key, `weeks` or `tz`, `404` for a missing or foreign workspace or a project the caller may not
see. An archived project is readable.

## Empty project

`people` is `[]`, `unassigned` is all zeros.

## Not in this change

The screen, availability from the planner, idle members, a comparison with the previous period, the
summary response (it does not change).
