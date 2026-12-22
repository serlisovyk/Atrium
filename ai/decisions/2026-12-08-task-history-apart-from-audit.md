# Task history is its own table, apart from the audit log

Date: 2026-12-08 · Status: accepted

## Context

A task needs a record of what changed, who did it and when: its timeline, and the burndown of a
sprint, which reads the past from it. The audit log records who changed accounts, roles and
projects, for security; it answers another question.

## Decision

- The history is the table `task_events`, not rows of `audit_events`.
- One event per changed field: a kind, a `before` and an `after` (JSON). The kinds and the shape of
  each pair are zod schemas in `@atrium/shared`. The description has no values (no diff); a status
  carries its category, so burndown does not join statuses that may be deleted.
- The actor is a plain `uuid` with no foreign key, as in the audit log. The task is a foreign key
  with `ON DELETE CASCADE`: the history of a deleted task goes with it.
- An event is written in the transaction of the change, through `TaskHistoryService`: a failed
  change leaves none, a change that alters nothing writes none. A change the caller causes
  indirectly (tasks moved by a status deleted with `moveTo`, an assignee cleared when a member or a
  guest leaves) is written with the caller as the actor.

## Consequences

- A kind added later (labels, points, sprints) is a value of the enum, a schema and a migration, in
  the issue that adds the feature.
- Unlike the audit log, no trigger forbids updating a row: the history is not evidence.
- Changing only the category of a status moves no task and writes no event: burndown reads the
  category stored in each event, not the current one.
- Two changes to one task at the same instant read the same "before"; no row lock is added.

## Rejected

- Rows of `audit_events` for tasks: they would flood the workspace audit log, and its `details` hold
  strings only.
- One event per request with a list of changes: a reader of one kind (status) would open every
  event.
