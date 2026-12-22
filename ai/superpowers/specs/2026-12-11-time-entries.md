# Time entries

Spec for MY-530: manual records of time spent on a task, and the spent sum in the task. The timer,
the sprint report and the web UI are separate tasks.

Author's answer (issue, 2026-12-07): time is kept per person; a task, a team and a sprint are sums
of entries.

## Entry

`/api/v1/workspaces/:slug/projects/:key/tasks/:number/time-entries`. An entry is
`{ id, taskId, author, date, minutes, note, createdAt, updatedAt }`.

- `date` is a calendar day, `YYYY-MM-DD`, sent by the client: it is the day in the client's time
  zone, and the server never converts it (the way `today` of the task list works). Any valid date is
  accepted, a future one too.
- `minutes` is an integer from 1 to 1440. `note` is optional, trimmed, up to 500 characters, `""` by
  default.
- `author` is `{ id, name }`, found by account, so a person who left the workspace keeps their name;
  `null` only when the account itself is gone. An author is never taken from the body.

## Routes

- `GET` answers `200 { entries }`, the newest day first, then the newest record: for everyone who
  can open the project, an archived one too. A task without entries gives `[]`.
- `POST` (`{ date, minutes, note? }`) answers `201 { entry }`, the caller is the author.
- `PATCH /:id` (`{ date?, minutes?, note? }`, at least one) answers `200 { entry }`; a body that
  changes nothing changes nothing and sends no event.
- `DELETE /:id` answers `204`; the entry is deleted for good.
- Writes are for an `owner`, an `admin` and a `member` on any task of the project; a guest only on a
  task they are the assignee of, else `403` `FORBIDDEN`. A task in a completed sprint takes entries.
- Nobody changes or deletes the entry of someone else, an `owner` and an `admin` included: `403`
  `FORBIDDEN`.
- An archived project is `409` `PROJECT_ARCHIVED` for every write. `401` without a token; `400`
  `VALIDATION_FAILED` for a bad path or body (`details` maps the field to its code); `404` for a
  missing or foreign workspace, a project the caller may not see, a task that is not in the project,
  or an entry that is not on the task.

## Spent time in the task

- A task (list, board, my tasks, open, `task:*` events) has `spentMinutes`, the sum of its own
  entries, and `spentWithSubtasksMinutes`, the sum of its own entries and those of its subtasks.
  Both are integers, `0` without entries; a subtask has the same two numbers. They sit next to
  `estimateMinutes`.
- Deleting a task deletes its entries, and with a parent the entries of its subtasks.

## Events

After the commit, to the project room (`originId` as in every event): `time-entry:created` and
`time-entry:updated` carry `{ projectId, taskId, entry }`, `time-entry:deleted` carries
`{ projectId, taskId, entryId }`. The task events are not sent: a client that shows a sum refetches
the task on these events.

## Not in this change

The timer, the report of a sprint or of a person, the total of a team, a limit of entries per task
or per day, pagination of the list, editing or deleting by an admin, the web UI.
