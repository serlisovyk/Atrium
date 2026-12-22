# Soft delete with an explicit filter, not a Prisma extension

Date: 2026-12-15 · Status: accepted

## Context

Deleting a task used to remove the row, its subtasks, its history and its comments for good, so a
slip could not be undone. A task is now marked (`deletedAt`, `deletedById`) and kept in a trash of
its project until it is restored or deleted for good. Every read of tasks must then treat a trashed
task as nonexistent.

## Decision

- Every query of tasks that selects them by anything but their ids includes the constant
  `ACTIVE_TASK` (`{ deletedAt: null }`, in the constants of the tasks module): lists, the board, by
  number, subtasks and their counts, counts for analytics, the relations that point at a task
  (`task: { … }`, `from`, `to`), and the raw SQL by hand (`deleted_at IS NULL`).
- A query that must also reach trashed tasks says so in its name (`…IncludingTrashed`) and in the
  rule: a status delete and a status category change keep trashed tasks consistent, a member who
  leaves is cleared from them, and the cycle check of `blocks` links walks through them (a cycle
  through a trashed task would appear on restore).
- A module outside `tasks` imports the constant from the leaf `tasks/active`, as the index of
  `tasks` would close an import cycle.

## Consequences

- A forgotten filter makes a trashed task show through, so every read path has a test with a trashed
  task.
- The trash keeps its time entries, links and history; they come back with a restore.
- Rejected: a Prisma client extension that adds the filter by itself (it does not cover `include`,
  `_count`, nested relation filters or raw queries, so it hides a gap instead of removing it); a
  separate table for deleted tasks (the foreign keys of time, comments and links would need copies,
  and a restore would have to move them back).
