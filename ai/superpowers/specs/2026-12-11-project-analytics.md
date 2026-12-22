# Project analytics summary

Spec for MY-624: one read endpoint with the numbers of a project for the analytics screen. The
screen, and the workload by person, are later tasks.

## Request

`GET /api/v1/workspaces/:slug/projects/:key/analytics?weeks=8&tz=Europe/Kyiv`

- `weeks`: an integer from 1 to 26, default 8. The period is the current week and the `weeks - 1`
  before it.
- `tz`: an IANA time zone name, default `UTC`; an unknown name or a UTC offset such as `+02:00` is
  `400` `VALIDATION_FAILED`. It decides where a week starts and which day an instant falls on. Weeks
  start on Monday.
- A bad `weeks` (zero, 27, not a whole number) is `400` `VALIDATION_FAILED`.

## Response

`200` with:

- `period`: `{ from, to, weeks, timeZone }`. `from` is the Monday of the first week, `to` is today
  in `tz`.
- `tasks`: `{ total, byCategory, byPriority, overdue }`. Every task of the project counts, subtasks
  included. `byCategory` lists all five status categories and `byPriority` all five priorities, each
  `{ category | priority, count }`, in a fixed order, zeros included. `overdue` is the number of
  tasks due before today (in `tz`) that are not closed (`done` and `canceled` are closed), the same
  rule as the `overdue` filter of the task list.
- `throughput`: one `{ weekStart, completed }` per week of the period, oldest first, zeros included.
- `cycleTime`: `{ tasks, averageMinutes, medianMinutes }` over the tasks completed in the period;
  the two numbers are whole minutes and `null` when no task has a cycle.
- `spentMinutes`: the sum of the time entries of the tasks of the project whose day is in the period
  (from `from` to `to`).
- `sprints`: `null` when sprints are switched off in the project, else `{ velocity, active }`:
  `velocity` as in `GET .../sprints/velocity`, `active` the active sprint
  `{ id, number, name, burndown }` with the burndown of `GET .../sprints/:id/burndown` for the same
  `tz`, or `null` without an active sprint.

## What a completion is

A task is _completed_ when it is in a `done` status now. Its completion is its last move from
another category into `done` (a move between two `done` statuses is not one); a task with no such
move (created in a `done` status, or sitting in a status whose category was changed to `done` later)
completes when it was closed, else when it was created. Only top-level tasks count in `throughput`
and `cycleTime`, as in the velocity: a subtask never does, and a parent counts once whatever its
subtasks do (the `tasks` block above counts every task). The week of a task in `throughput` is the
week of its completion in `tz`; a task that was completed and then reopened is not in `throughput`
until it is done again, and counts once.

## Cycle time

For a completed task: from its first entry into the `started` category to its completion. A task
created in a `started` status enters it when it is created. Rework counts inside the cycle: a task
that went back from `done` into work and was finished again has one cycle, from the first start to
the last completion. A task that never was in `started` (backlog or to do straight to done) has no
cycle: it is in `throughput` but not in `cycleTime.tasks`. `averageMinutes` is the mean,
`medianMinutes` the median of the cycles, each rounded to a whole minute.

Statuses that changed category since keep the old numbers: the history stores the category of each
move (`task-history-apart-from-audit`); a task never moved is read by its status now.

## Access

Every member of the workspace who can open the project, guests included, an archived project too,
and while sprints are switched off. `401` without a token, `400` for a bad key, `weeks` or `tz`,
`404` for a missing or foreign workspace or a project the caller may not see.

## Empty project

Every count is `0`, `throughput` has `weeks` zero entries, `cycleTime` is
`{ tasks: 0, averageMinutes: null, medianMinutes: null }`, `spentMinutes` is `0`; `sprints` follows
the switch.

## Not in this change

The analytics screen, the workload by person (MY-625), a cached or stored summary, a comparison with
the previous period.
