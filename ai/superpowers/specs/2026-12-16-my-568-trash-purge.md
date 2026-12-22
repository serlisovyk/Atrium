# Automatic purge of the task trash

Spec for MY-568: a task stays in the trash for 30 days, then a nightly job deletes it for good; the
trash shows when.

## The retention

- `TRASH_RETENTION_DAYS = 30` in `packages/shared`: the API purges by it and the web app shows it.
- A task is due for the purge when its `deletedAt` is more than 30 days ago. A task deleted 29 days
  ago stays; a live task never goes. A subtask goes with its parent (the cascade of the database),
  together with its history, comments, time entries and links.

## The job

- `trash-purge` in the queue `maintenance`, every night at 03:00 UTC like the other two, retried 3
  times on a failure.
- It deletes in batches of 500, each batch its own statement, until a batch is shorter than 500: no
  long transaction. A task restored while the job runs is not deleted: the delete repeats the
  `deletedAt` condition.
- One log line with the total number of deleted tasks, not split by project:
  `Purged trashed tasks: <n>`.
- `pnpm --filter @atrium/api maintenance:run` runs it with the other jobs and prints one more line
  with the same text.
- No realtime event: a trash page that was open during the night keeps its row until the next fetch,
  and a restore of that row is `404` like any task that is not in the trash.

## The endpoint

`GET /api/v1/workspaces/:slug/projects/:key/trash` adds `purgeAt` to every item of `tasks`: an ISO
date-time, exactly `deletedAt` plus 30 days. Nothing else changes: the order, the access, the
errors. OpenAPI shows the field with the trashed task schema.

## The screen

The row of a task in `/workspaces/<slug>/projects/<KEY>/trash` gets one more part in its grey line,
after the subtasks:

- more than one day left: «Видалиться через N днів» (`Will be deleted in N days`) with the plural
  form of the language (`1 день`, `2 дні`, `5 днів`; `1 day`, `5 days`);
- the last day, or the term has passed and the night job has not run yet: «Видалиться сьогодні»
  (`Will be deleted today`).

N is the number of whole days from now to `purgeAt`, rounded up, so a task deleted just now says 30
and the last day is never shown as 0 days.

## The privacy page

`/privacy` stops saying that nothing is cleaned up. The «Як довго зберігається» part states: an
expired refresh token is deleted; an invitation 30 days after it expired or was revoked; a password
reset link right after it expires or is used; a deleted task is kept in the trash 30 days, then
deleted for good with its subtasks and history; a time-tracking timer running longer than 12 hours
is stopped (its entry is 12 hours), which changes stored time, not removes it. A new part says what
a request log line holds (method, path without the query, status, duration, request id, user and
workspace id), that bodies, passwords, tokens and cookies are never logged, and that the application
writes the lines to the output of the server process and sets no retention period for them. The date
under the title becomes 16 December 2026.
