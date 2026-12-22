# Velocity and burndown of sprints

Spec for MY-528: two read endpoints over the sprints of a project. The charts in the web app are a
later task.

## Velocity

`GET /api/v1/workspaces/:slug/projects/:key/sprints/velocity` answers `200 { sprints }`: the last
completed sprints of the project (at most 10), ordered by number, each
`{ id, number, name, startPoints, completedPoints }`.

- `startPoints` and `completedPoints` are the numbers fixed when the sprint started and completed.
- A project without a completed sprint answers `{ sprints: [] }`.

## Burndown

`GET /api/v1/workspaces/:slug/projects/:key/sprints/:id/burndown?timeZone=Europe/Kyiv` answers
`200 { burndown }`: `{ sprintId, startPoints, days }`, one day per date from `startDate`, each
`{ date, scope, remaining, ideal }`.

- `timeZone` is an IANA name; default `UTC`; an unknown name is `400` `VALIDATION_FAILED`. It
  decides which day an event of the history falls on. A date cannot do that (the task filters send
  `today`, a date, because they compare dates; here instants are placed on days).
- Only an `active` or a `completed` sprint has a burndown: a planned one is `409` `SPRINT_STATE`.
- The numbers are rebuilt from the task history, nothing is stored. A day is sampled at its end:
  `scope` is the sum of the points of the top-level tasks in the sprint, `remaining` the part of it
  whose status category is not `done`. A task counts in `scope` from the day it is created in the
  sprint or moved into it, and stops when it is moved out. Closing a task lowers `remaining` on its
  day, reopening raises it again, adding a task after the start raises `scope` and `remaining`,
  removing one lowers both, a points change moves both. Subtasks have no points.
- The last day is the sprint's `endDate`, or the day it was completed (or today, if still active)
  when it has no end date; a sprint that runs past its `endDate` is shown up to today or its
  completion day. The tasks the completion moved to the next sprint do not leave `scope` (the move
  out of the sprint in the last seconds before the sprint was completed is not counted): a completed
  sprint is read as it was just before.
- `scope` and `remaining` are `null` for the days after today (an active sprint) and after the
  completion day.
- `ideal` is the straight line from `startPoints` to 0: `startPoints * (n - i) / n` at the end of
  day `i` (counted from 1) of the `n` planned days, rounded to two decimals; `0` after the planned
  end.
- At most 366 days are listed, from the start date.
- A task deleted since has no history left and is not counted.

## Access

Every member of the workspace who can open the project, guests included, an archived project too,
and while sprints are switched off. `401` without a token, `400` for a bad key, id or time zone,
`404` for a missing or foreign workspace, a project the caller may not see, or a sprint that is not
in the project.

## Not in this change

The chart UI, a velocity average, burndown of a planned sprint, a stored daily snapshot.
