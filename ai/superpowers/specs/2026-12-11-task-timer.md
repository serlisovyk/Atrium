# Task timer

Spec for MY-531: a timer that runs on a task and, when it stops, logs a time entry by itself. The
web UI is MY-533. The entries it creates are those of `2026-12-11-time-entries.md`.

Author's answer (issue, 2026-12-11): a forgotten timer has no limit and is not cut; the nightly
`stop-forgotten-timers` job (timers older than 12 hours) comes with the queues in MY-565, nothing of
it is built here.

## Timer

A person has at most one timer, across every workspace. It is `{ id, startedAt, date, task }`;
`startedAt` is the moment the server started it (ISO), `date` is the calendar day (`YYYY-MM-DD`) the
client sent when it started the timer, in its own time zone: the entry the timer makes is logged on
that day and the server never converts it (the way the day of a time entry works). `task` is
`{ id, number, title, projectId, projectKey, workspaceSlug }`, so a client can show and open the
task from any workspace.

## Routes

- `GET /api/v1/timer` answers `200 { timer }`, `timer` is `null` when nothing runs. It reads the
  caller's timer only.
- `POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/timer` (`{ date }`) starts a timer on
  the task and answers `200 { timer, entry }`. Rights are those of logging time: an `owner`, an
  `admin` and a `member` on any task of the project, a guest on a task they are the assignee of
  (`403` `FORBIDDEN`), an archived project is `409` `PROJECT_ARCHIVED`.
  - A timer that runs on another task is stopped first and saved like a stop does it; `entry` is the
    entry that made, `null` when there was none to save (under a minute) or nothing ran.
  - Starting on the task the timer already runs on changes nothing: the same timer, `entry` is
    `null`, no event.
  - Two starts at once by one person are retried once; if the start still conflicts it answers `409`
    `CONFLICT`.
- `POST /api/v1/timer/stop` stops the caller's timer and answers `200 { entry }`: the new time
  entry, or `null` when the timer ran less than a minute. `404` `NOT_FOUND` when nothing runs.
- `401` without a token; `400` `VALIDATION_FAILED` for a bad path or body (`date` missing or not a
  calendar day); `404` for a missing or foreign workspace, a project the caller may not see or a
  task that is not in the project.

## What stopping does

- The entry is the caller's, on the task of the timer, on the `date` of the timer, `minutes` = whole
  minutes between `startedAt` and the stop, rounded down, with an empty note. There is no upper
  limit: a timer of 30 hours makes an entry of 1800 minutes. Under one minute nothing is saved, and
  the timer is gone all the same.
- The timer and the entry change in one transaction; a timer that another request has already
  stopped makes no second entry.

## When a timer is stopped by the server

- The project is archived: every timer on its tasks is stopped and saved.
- A person is removed from a workspace or leaves it, becomes a guest of it, or a guest is removed
  from a project: their timer on a task of that workspace (that project) is stopped and saved.
- A task is deleted (its subtasks too), or the project is deleted: the timers on those tasks are
  removed without an entry.

## Events

- To the personal room of the user, after the commit, to every tab of theirs (no `originId`):
  `timer:started` `{ timer }` and `timer:stopped` `{ taskId, entry }` (`entry` is `null` when none
  was saved). A switch sends `timer:stopped` for the old task and then `timer:started`.
- A saved entry is also announced to the project room as `time-entry:created`, like one logged by
  hand.

## Not in this change

The `stop-forgotten-timers` job and any limit or cut of a timer, a pause, a note on the timer, the
web UI, a timer removed by deleting a workspace or a guest losing the assignee role while it runs.
