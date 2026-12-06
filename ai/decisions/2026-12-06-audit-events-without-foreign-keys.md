# Audit events are append-only and hold no foreign keys

Date: 2026-12-06 · Status: superseded by 2026-12-06-audit-log-append-only-trigger.md

## Context

The audit log must outlive what it describes: deleting a workspace keeps its events
(`ai/superpowers/specs/2026-12-04-account-and-workspaces-design.md`), and the thesis wants a trail of
actions on accounts and roles that nobody can rewrite. The ban history was left to it
(`ban-fields-on-user`).

## Decision

- `AuditEvent` has `actorId`, `targetId` and `workspaceId` as plain `uuid` columns, with no foreign key
  to `User` or `Workspace`. Deleting an account or a workspace never deletes, nulls or blocks an event.
- The log is append-only through the API: `AuditService` records and reads, no route or method updates
  or deletes a row. Nothing in the database forbids it; the API is the only writer.
- An event is written through the client of the transaction that makes the change
  (`AuditService.record`): the action and its event stand or fall together. A failed request writes nothing.
- An event holds ids, a type and, for a ban, its reason; never a password, a hash, a token or a link. The
  names shown in the admin's list are read from `User` when the list is asked for, `null` once the
  account is gone.
- Account events have no workspace; the admin's route lists only those, so workspace events never
  reach the admin area.

## Consequences

- The database does not guarantee that an id still names a record: a reader treats a missing account as
  `null`.
- A later event needing more than a reason adds a column or a details field, with its own record.
- Rejected: a foreign key with `ON DELETE SET NULL` (the event loses who acted); copying email and name
  into the event (personal data kept in a log that cannot be edited); a database trigger or a revoked
  `UPDATE` and `DELETE` grant (the API is the only writer, so it adds setup without a second writer to
  stop); writing the event after the transaction or from an interceptor (an action can happen without
  its event).
