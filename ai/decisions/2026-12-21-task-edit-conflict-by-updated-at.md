# A task edit conflict is checked by `updatedAt`, answered `TASK_EDIT_CONFLICT`

Date: 2026-12-21 · Status: accepted

## Context

Two people open a task and both edit the description: the second `PATCH` silently overwrites the
first. Realtime refreshes the cache of the others but cannot save a person who is already typing in
an open editor. Board drags, status changes and the MCP tools overwrite on purpose and must keep
doing so.

## Decision

- `PATCH` of a task takes an optional `expectedUpdatedAt`, the `updatedAt` the client saw. Sent, it
  is checked whatever fields change; the client decides when to send it (the web: the title and the
  description only). Not sent: the last write wins, as before.
- The version is the existing `updatedAt` (`Timestamptz(3)`, milliseconds like a JS `Date` and the
  ISO string of the response). No `version` column, no migration, no truncation.
- The check is the first write of the update transaction: one `updateMany` by `id`, `projectId` and
  `updatedAt` through the task repository. Postgres locks the row, a concurrent writer waits and
  fails the condition after it, so of two requests with one version exactly one wins. It is not
  read, compare, write.
- No match: `409`, code `TASK_EDIT_CONFLICT`, the current task in `details.task` so the web needs no
  second request. Nothing was written, so no history entry, no realtime event, no notification. The
  text is translated by the code (`errors-translated-by-code`).
- Any write to the row moves `updatedAt`: a move, a subtask or a link of someone else can give a
  false conflict. Accepted: the web keeps the text the user typed.

## Consequences

- A similar field on another resource follows the pattern (`ai/rules/architecture/api.md`).
- Rejected: a `version` integer (a column and a migration for a precision problem that does not
  exist); checking only the text fields on the server (the client knows what it is protecting);
  read, compare, write (two requests can both pass the read).
