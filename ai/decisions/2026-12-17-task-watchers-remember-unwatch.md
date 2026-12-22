# A manual unwatch is remembered on the row, and nothing watches for the person again

Date: 2026-12-17 · Status: accepted

## Context

A person watches a task to hear about its comments and status changes. The system also watches for
them: the creator, the new assignee and the author of a comment. If a comment of theirs subscribed a
person again, an unwatch would never hold; if an unwatch deleted the row, nothing would tell the
next comment that the person had already said no.

## Decision

- `task_watchers` keeps the row of an unwatch with `unwatchedAt` set. A row with `unwatchedAt` null
  is a watcher.
- The automatic paths (task created, assignee set, comment added) only insert a row that does not
  exist, so they leave a marked row alone. Only `PUT .../watch` clears the mark.
- Unwatching a task that was never watched writes a marked row too: the person said no before the
  system could say yes.
- The counts (`watcherCount`, `isWatching`) and the recipients of `task_status_changed` and
  `task_commented` read only the rows without the mark.
- Losing access to the task's project deletes the rows, marked ones too
  (`notifications-deleted-on-access-loss`): a person who comes back starts as if they had never
  touched the task.

## Consequences

- A person who unwatched their own task hears no comments or status changes about it, and still
  hears `task_assigned`.
- The table grows by a row per person who unwatched, and is cleaned with the task or the access.
- Rejected: deleting the row on unwatch (the next automatic path would subscribe the person again);
  a per-person list of muted tasks beside the watchers (two tables for one fact).
