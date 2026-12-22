# Audit log append-only in the database

**Goal:** MY-460: PostgreSQL rejects `UPDATE` and `DELETE` of a row of `audit_events`; the log is
written and read as before. No change a user sees, so no spec.

**Decisions:** a new record `audit-log-append-only-trigger`. It reverses one rejected alternative of
`audit-events-without-foreign-keys` (a database trigger) and restates what stays in force there; the
old record gets `superseded by`.

## Choices made in this plan

- **A row trigger, one migration.** `audit_events_reject_change()` (PL/pgSQL, raises an exception)
  and the trigger `audit_events_append_only`, `BEFORE UPDATE OR DELETE ... FOR EACH ROW`.
  Hand-written SQL in a migration `audit_append_only`; the Prisma model does not change.
- **Error code.** `restrict_violation` (`23001`): the class of an integrity rule, not a permission
  (`42501` would suggest a grant). The message names the table and the verb (`TG_OP`).
- **Raw SQL next to Prisma migrations.** `prisma migrate dev` diffs the migrations (replayed on a
  shadow database) against `schema.prisma`; Prisma does not introspect functions or triggers, so the
  trigger is neither dropped as drift nor reported. Checked on the throwaway database:
  `migrate dev --create-only` after the migration says the schema is in sync and writes no
  migration. The SQL lives in the migration alone; `db push` or `migrate reset` replay it, `db push`
  on a fresh database would not (the repo never uses it).
- **No protection against `TRUNCATE`** (the recommendation of the issue). A `BEFORE TRUNCATE`
  statement trigger would stop wiping a dev or test database, which is wanted. Rejected: it is a
  guard against mistakes, and a trigger never stops the table owner (the API's own role owns the
  table) who can `DROP TRIGGER`, `ALTER TABLE ... DISABLE TRIGGER` or `DROP TABLE`; the record says
  so. Revoking `UPDATE`/`DELETE`/`TRUNCATE` from the API role would need a second database role and
  setup the repo has not got.
- **The integration cleanup stops deleting events.** `deleteTestData` and `deleteTestEvents` of
  `audit.integration.spec.ts` delete events by test users: that now hits the trigger. Rejected: a
  `TRUNCATE` in a Vitest global setup (it would wipe the author's audit rows on whatever database
  `DATABASE_URL` names, while the cleanup so far touched only rows of the `*.test` domains). Chosen:
  leave the events alone. Every test reads by its own fresh ids (a new user, a new workspace),
  events hold no foreign key (`audit-events-without-foreign-keys`), so leftovers collide with
  nothing; the table grows on a test database until it is recreated or truncated by hand, which the
  record states. A test that assumed an empty log (the admin list reads the newest page of every
  account event) already filtered by its own users.
- **`AuditService` and the API stay as they are.** It only `create`s and reads; the error of the
  trigger is not handled specially, the code never reaches it.
- **Where the guarantee is tested.** The e2e project runs on a fake Prisma that knows nothing of
  triggers, so the check is an integration spec on PostgreSQL:
  `audit-append-only.integration.spec.ts`.

## Layout

- `apps/api/prisma/migrations/<timestamp>_audit_append_only/migration.sql`: function and trigger.
- `apps/api/tests/integration/audit-append-only.integration.spec.ts`: `update`, `updateMany`,
  `delete`, `deleteMany`, a raw `UPDATE` and `DELETE` fail and the row is unchanged; `create` and
  reads work. `TRUNCATE` is not tested: it takes a lock that would stall the parallel specs writing
  events.
- `apps/api/tests/support/integration.ts`, `audit.integration.spec.ts`: no event deletion.
- `ai/decisions/2026-12-06-audit-log-append-only-trigger.md`, its line in the index, the old
  record's status; `ai/rules/security.md`: the audit-log line.

## Tasks

Commits on `my-460-audit-append-only`.

1. **Docs.** This plan (`docs:`).
2. **The trigger.** The migration, the integration spec, the cleanup without event deletion
   (`feat:`). Test first: the spec fails on the current database (the writes succeed), then the
   migration; the cleanup change goes in the same commit because the existing specs would fail
   without it.
3. **Docs.** The decision record, the index, the superseded status, `ai/rules/security.md`
   (`docs:`).

## Verification

The checks of `AGENTS.md`, `test:integration` at least three full runs on `atrium-pg-my-460` (port
55460). By hand: `UPDATE` and `DELETE` through `psql` are rejected, a new event is written through
the API, `GET /api/v1/admin/audit` answers on port 3460; `migrate dev --create-only` reports no
drift.
