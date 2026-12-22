# Time is kept per person, by the client's calendar day, and the sums are computed

Date: 2026-12-11 · Status: accepted

## Context

A team wants to know how long a task, a person and a sprint took. The records could be one number on
the task or one record per person; a day could be a moment the server converts or a date the client
names.

## Decision

- Time is recorded per person: a time entry has one author, a task, a day, whole minutes and a note.
  The time of a task, of a team or of a sprint is a sum of entries, never a stored total.
- The day is a calendar date (`YYYY-MM-DD`, `@db.Date`) that the client sends as it reads it in its
  own time zone, the way `today` of the task filters works. The server never converts it and has no
  time zone setting.
- Only the author changes or deletes an entry, an owner and an admin included; a guest logs time
  only on a task assigned to them. The author is a bare id without a foreign key, resolved to a name
  by account when read (`task-feed-resolves-ids-on-read`), so a removed member stays named.
- A task answer carries `spentMinutes` (its own entries) and `spentWithSubtasksMinutes`, summed in
  the database by `TimeEntriesService`, which `TasksModule` imports; the routes live in
  `tasks/time-entries`, which imports `TasksModule`.

## Consequences

- A report by person or by sprint reads the entries; nothing has to be recounted after an edit.
- A client in another time zone logs the day it sees: the same moment may fall on two dates for two
  people.
- An entry that must be fixed for someone else is deleted and logged again by its author.

## Rejected

- One total per task: loses who spent the time and cannot be corrected without overwriting.
- A moment (`timestamptz`) converted to a day on the server: needs a time zone per user or per
  workspace.
- Editing by an admin: the author's decision is that nobody changes the entry of someone else.
