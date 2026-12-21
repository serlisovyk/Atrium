# Task edit conflict

**Behavior change (an endpoint).** `PATCH /workspaces/:slug/projects/:key/tasks/:number` takes an
optional `expectedUpdatedAt`. When it is sent and the task changed since the client saw it, nothing
is written and the answer is `409` with the current task. Decisions of the author (2026-12-21).

## Request

`expectedUpdatedAt`: optional ISO date-time (`z.iso.datetime()`), the `updatedAt` of the task the
client last saw. The body still needs at least one field to change: `{ "expectedUpdatedAt": ... }`
alone is `400`.

## Behavior

- Sent, equal to the stored `updatedAt`: the task is changed as before, `200`, the response has the
  new `updatedAt`.
- Sent, different from the stored `updatedAt` (the task changed meanwhile, or the time is made up):
  `409`, nothing is written, no history entry, no realtime event, no notification.
- Not sent: as before, the last write wins (board drag, status change, MCP tools).
- The check applies to any set of fields; the client decides when to send it (the web sends it for
  the title and the description only, MY-701).
- Any write to the task row moves `updatedAt`, so a move, a subtask or a link of another user can
  give a false conflict. Accepted: the user's text is kept by the web.
- Access is unchanged and checked first: another user's task or workspace is `404`, a role that may
  not change the fields is `403`, an archived project is `409 PROJECT_ARCHIVED`.
- A guest sending only `statusId` with `expectedUpdatedAt` is still a guest changing the status
  only.

## The conflict answer

`409`, `error.code` is `TASK_EDIT_CONFLICT`, `error.message` is English, `error.details.task` is the
current task as `GET` of the task gives it (`taskWithWatchSchema`), so the web needs no second
request. The web translates the text by the code (`uk` and `en`).

## Precision

`updatedAt` is `Timestamptz(3)`: milliseconds, as a JS `Date` and as the ISO string of the response.
The value the client sends is compared as it is: no truncation, no `version` column, no migration.
