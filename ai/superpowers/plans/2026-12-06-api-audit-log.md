# API audit log: model and account events

**Goal:** MY-435: the `AuditEvent` model, a service that records events, the six account events and
`GET /api/v1/admin/audit` for the server admin. Behavior: the spec of the same name.

**Decisions:** a new record `audit-events-without-foreign-keys` (append-only by the API, events
outlive what they name). `ban-fields-on-user` already points at the audit log as the ban history.

## Choices made in this plan

- **Same transaction.** Every event is written through the client of the transaction that makes the
  change (`record(event, client)`, like `closeAll(userId, client)`), so an action and its event
  stand or fall together. Unban gains a transaction where it had none. Rejected: writing after the
  transaction (an action without an event if the process dies between them), and a Nest interceptor
  (it would have to know each action's actor, target and outcome).
- **Event types.** A Prisma enum `AUDIT_EVENT_TYPE` with the six account values, mirrored by the
  `AUDIT_EVENT_TYPE` constant of `@atrium/shared`; the next issue adds its values to both. The kind
  of the target follows from the type, so there is no `targetType` column until a type needs it.
- **No foreign keys.** `actorId`, `targetId` and `workspaceId` are plain `uuid` columns: a deleted
  workspace keeps its events (the spec requires it) and a deleted account, once there is deletion,
  keeps its history. The names in the list are read from `User` at request time (`UsersService`),
  `null` for a missing account. Rejected: snapshotting email and name into the event (personal data
  copied into a log that cannot be edited) and `ON DELETE SET NULL` (loses who acted).
- **Append-only by the code.** `AuditService` exposes `record` and a read, nothing else; the API has
  no route that changes a row. A database trigger or a revoked grant is left out (spec, "Not in this
  change"): the only writer is this API.
- **`reason`, not JSON.** The ban reason is the only detail an account event has, so it is a
  nullable text column. A later event that needs more adds a column or a `details` field with its
  own record.
- **Account events are the rows with no workspace.** The admin read filters `workspaceId: null`, so
  the workspace events of the next issue never reach the admin area (`ai/rules/security.md`: it
  handles accounts only).
- **Pagination.** `page` and `pageSize` with a `total`, as `GET /admin/users` does, with its own
  constants in the `audit` topic. Cursors were rejected: nothing else in the API uses them and the
  admin pages by number.
- **Routes.** `AdminController` takes the prefix `admin`, its routes `users...` and `audit`. The
  read is `AdminService.listAudit`: it asks `AuditService` for the page and `UsersService` for the
  names of the accounts on it.
- **Modules.** `modules/audit` (`AuditModule` exports `AuditService`) is imported by `account`,
  `password-reset` and `admin`. `PasswordResetService.createLink` takes the admin's id first.

## Layout

- `packages/shared/src/audit/` (`constants`, `schemas`, `types`): `AUDIT_EVENT_TYPE`, the page
  limits, `auditEventSchema`, `auditEventsQuerySchema`, `auditEventsResponseSchema`.
- `apps/api/prisma/models/audit-event.prisma`, one migration `create_audit_events`.
- `apps/api/src/modules/audit/`: module, service, constants (the select), types.
- `account`, `password-reset`, `admin` services record; `admin` controller, DTOs, Swagger and a
  mapper gain the read; `UsersService` gains `findSummariesByIds`.
- Tests: `tests/e2e/audit/` (the six events and the read, with the fake database),
  `tests/integration/audit.integration.spec.ts` (PostgreSQL: the events written by the actions, the
  read, paging, events of a deleted workspace and of a deleted account kept), the fake gets an
  `auditEvents` store.

## Tasks

Commits on `my-435-api-audit-log`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract.** The `audit` schemas and constants (`feat:`). Test first: the schema specs.
3. **Model, service, password events.** The model and migration, `AuditService.record`,
   `password_changed` and `logged_out_everywhere` (`feat:`). Test first: the e2e cases, no secret in
   a stored event.
4. **Reset link events.** `reset_link_created`, `password_reset` (`feat:`). Test first: e2e,
   including that nothing is written when the link is unknown or used.
5. **Ban events.** `account_banned` with its reason, `account_unbanned` (`feat:`). Test first: e2e.
6. **The admin read.** `GET /admin/audit` (`feat:`). Test first: e2e (order, paging, guard, bad
   query, no secret in the answer, OpenAPI) and an integration test on PostgreSQL.
7. **Docs.** The decision record and its index, `ai/rules/security.md`, `ai/map.md`, `README.md`
   (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3435, Postgres `atrium-pg-my-435`,
with `ADMIN_EMAIL` set inline: change a password, log out everywhere, make a reset link and use it,
ban and unban; then `GET /admin/audit` as the admin (the six events, newest first, paging), without
a token, as another user, and with `page=0`, `pageSize=101`, `page=abc`.
