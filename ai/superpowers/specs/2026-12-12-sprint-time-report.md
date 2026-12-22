# Time report by sprint and by period

Spec for MY-534: two read endpoints that answer how much time was spent and how much was estimated,
per task and per person. The screen is a later task (MY-535).

## Requests

- `GET /api/v1/workspaces/:slug/projects/:key/sprints/:id/time-report?tz=Europe/Kyiv`
- `GET /api/v1/workspaces/:slug/projects/:key/time-report?from=2026-12-01&to=2026-12-31`

- `tz` (sprint report only): an IANA time zone name, default `UTC`, as in the analytics; an unknown
  name or a UTC offset is `400` `VALIDATION_FAILED`. It decides which day a `sprint_changed` event
  falls on and what "today" is. The period report has no `tz`: the days of entries are calendar
  days, and a `tz` sent to it is ignored.
- `from`, `to`: required dates `YYYY-MM-DD`, both days included. `to` before `from`, or a period of
  more than 366 days, is `400` `VALIDATION_FAILED`, like a missing or malformed date.
- `:id` is not a sprint of the project: `404`. The sprint is `planned`: `409` `SPRINT_STATE`, as for
  the burndown.

## Response

`200` with `{ report }`:

- `period`: `{ from, to, timeZone }`, `timeZone` is `null` in the period report. For a sprint `from`
  is its start date and `to` its end date, or, without one, the day it was completed (completed
  sprint) or today in `tz` (active sprint). For the period report they are the query.
- `sprint`: `{ id, number, name }` for the sprint report, `null` for the period report.
- `spentMinutes`: the team total, the sum of the counted entries.
- `estimateMinutes`: the sum of the estimates of the rows that have one.
- `tasks`: one row per top-level task, by task number:
  `{ key, number, title, estimateMinutes, spentMinutes, differenceMinutes }`. `estimateMinutes` is
  the estimate of the task itself, `null` when it has none; `spentMinutes` its own entries plus
  those of its subtasks; `differenceMinutes` is `spentMinutes - estimateMinutes` (positive: over the
  estimate), `null` without an estimate.
- `people`: `{ userId, name, spentMinutes }` per author with counted time, most time first (`name`
  is `null` for an account that no longer exists).

## What counts

A time entry is counted in a report when:

- its day is inside the period (a sprint's dates, or `from` to `to`); and
- for a sprint report, on that day (the state at the end of the day in `tz`, as the burndown reads
  it) its top-level task was in that sprint, by the `sprint_changed` history of the task. A task
  that left the sprint on day `D` counts its entries up to `D - 1` in that sprint, those of `D` go
  to where it moved. The tasks the completion of a sprint moves to the next sprint are an exception:
  that move does not take away the entries of the sprint's last days (the burndown's rule).

An entry of a subtask belongs to the task that is its parent now. A running timer is not an entry
and is never counted. The estimate is not split between sprints: a task that lives in two sprints
shows its whole estimate in both.

A sprint report lists a task when it has counted time, or it was in the sprint at the end of the
last day of the period (planned work that got no time yet). A period report lists the tasks that
have time in it.

## Who sees which people

`owner` and `admin` see every author in `people`. `member` and guest see only their own row (none
when they have no counted time) and the team total in `spentMinutes`; the `tasks` table is the same
for everyone.

## Access

Every member who can open the project, guests included, an archived project too, while sprints are
switched on or off. `401` without a token, `404` for a missing or foreign workspace or a project the
caller may not see, or a foreign sprint.

## Empty

No counted time: `spentMinutes` and `estimateMinutes` are `0` (a sprint report still lists the tasks
of the sprint), `tasks` and `people` are empty.

## Not in this change

The screen (MY-535), an export, a report of a person across projects, a split of the estimate
between sprints, a subtask as its own row.
