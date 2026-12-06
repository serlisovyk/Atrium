# The audit log is append-only in the database, and holds no foreign keys

Date: 2026-12-06 · Status: accepted

## Context

`audit-events-without-foreign-keys` kept the log append-only only because the API never updates or
deletes a row, and rejected a database trigger as setup without a second writer to stop. The thesis
wants a trail that nobody can rewrite, and the writer to stop is a bug in the API or a hand-written
query on the database.

## Decision

- A row trigger `audit_events_append_only` (`BEFORE UPDATE OR DELETE`, in a hand-written migration)
  raises `restrict_violation`: no `UPDATE` or `DELETE` of an `audit_events` row succeeds, from the API
  or from `psql`. Reads and `INSERT` are untouched; there is no route that changes the log.
- `TRUNCATE` is not blocked, so a development or test database can still be reset.
- Still in force from `audit-events-without-foreign-keys`: `actorId`, `targetId` and `workspaceId` are
  plain `uuid` columns with no foreign key, so deleting an account or a workspace never touches an
  event; an event is written through the client of the transaction that makes the change
  (`AuditService.record`); it holds ids, a type, a ban reason and `details`, never a secret; the
  admin's list shows account events only.
- Integration tests never delete events: they read by ids they just created, and the table grows on a
  test database until it is recreated or truncated by hand.

## Consequences

- A guard against mistakes and ad-hoc queries, not against the table owner: the API's role owns the
  table and can drop the trigger or disable it, and a superuser can too.
- A change to the log's rows (a correction, a retention job) needs a migration that drops the
  trigger first, so it cannot happen quietly.
- Rejected: a `BEFORE TRUNCATE` trigger (it would stop resetting a database, and the owner can bypass
  it as well); revoking `UPDATE`, `DELETE` and `TRUNCATE` from the API's role (a second database role
  and setup the repo has not got); a `TRUNCATE` in the tests' setup (it would wipe the audit log of
  whatever database `DATABASE_URL` names).
