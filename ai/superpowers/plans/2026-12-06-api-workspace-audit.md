# API workspace audit log

**Goal:** MY-436: the eleven workspace events written to the audit log and
`GET /api/v1/workspaces/:slug/audit` for owner and admin. Behavior: the spec of the same name.

**Decisions:** a new record `audit-event-details` (a `details` column, a target that may be empty).
Builds on `audit-events-without-foreign-keys`: the model, `AuditService.record` in the action's
transaction and the page shape stay as MY-435 made them.

## Choices made in this plan

- **Event types.** Eleven new values in the Prisma enum and in `AUDIT_EVENT_TYPE`:
  `workspace_created`, `workspace_renamed`, `workspace_slug_changed`, `workspace_deleted`,
  `ownership_transferred`, `invite_created`, `invite_revoked`, `invite_used`, `member_role_changed`,
  `member_removed`, `member_left`. Rename and slug change are two types, so one `PATCH` that changes
  both writes two events and each says one thing. A `PATCH` that changes neither writes none.
  Rejected: one `workspace_updated` with a diff (the reader would parse it to tell what happened).
- **`details`, not more columns.** A nullable `jsonb` column `details`, an object of strings: old
  and new value of a rename (`from`, `to`), name and slug of a created or deleted workspace, role of
  an invite and its id, old and new role of a member. The table in the spec lists the keys of each
  type. The shared schema is `z.record(z.string(), z.string()).nullable()`, so the API parses what
  it reads from `jsonb` and never casts. Rejected: a column per fact (most are empty for most types)
  and a zod union per type (the log is read, never branched on; a reader prints the type and the
  keys).
- **`targetId` may be empty.** A workspace event or an invite event has no account as its target, so
  the column drops `NOT NULL`; the target is set only when an event is about a person (role changed,
  removed, left, ownership transferred). Rejected: the workspace id as the target (it would never
  resolve to an account and the reader would have to know which types mean what).
- **Secrets.** `details` holds names, slugs, roles and the invite id, never a token, a hash or a
  link. The tests assert that no token appears in the stored rows or in the answer.
- **Same transaction, one write per action.** As in MY-435: `record(event, transaction)`. Create,
  update, delete, remove and revoke gain a `$transaction` where they had a single statement. Create
  and update catch the unique-constraint error outside the transaction (an error aborts it in
  PostgreSQL). `invite_used` is written only when the member was added (an already joined member
  writes nothing).
- **`from` of a rename comes from the guard's context.** The workspace the guard loaded is the old
  value; a concurrent rename between the guard and the update could name a wrong `from`. Reading
  again inside the transaction was rejected: the log would be exact for a race nobody can observe,
  at one more query.
- **The read lives in `modules/workspaces`.** `AuditService` (in `modules/audit`, which imports no
  other feature) gains `listAccountEvents` and `listWorkspaceEvents`, both answering the shared page
  with the names of actor and target read from `User` through `UsersService`; the admin read
  delegates to the first and its mapper moves with it. The controller `WorkspaceAuditController`
  sits in `modules/workspaces` because the route needs `@WorkspaceMember`, and `workspaces`,
  `members` and `invites` import `AuditModule`: a controller inside `audit` would import
  `workspaces` back, a cycle.
- **404 for a member, not 403.** The guard keeps its rule (`403` for a role that is not allowed).
  The audit route takes `@WorkspaceMember()` and the service answers `404` `Workspace not found` to
  a role that is not owner or admin: the log is not announced to people who cannot read it, and the
  answer is the stranger's. Rejected: a second mode of the decorator (a change to the guard every
  route shares for one route).
- **Events of a deleted workspace.** They stay in the table (spec of MY-435) and no route reads
  them: the workspace route answers `404` once it is gone, and the admin read stays accounts only
  (`workspaceId` empty), so a deleted workspace's log is kept, not shown. A reader of it is a later
  issue if one is wanted.
- **Index.** `(workspace_id, created_at desc, id desc)` for the workspace read.

## Layout

- `packages/shared/src/audit/`: the eleven values, `details` in `auditEventSchema`.
- `apps/api/prisma/models/audit-event.prisma`, one migration `audit_workspace_events`: the enum
  values, `details`, `target_id` nullable, the index.
- `apps/api/src/modules/audit/`: `record` takes `workspaceId`, `details` and an optional target; the
  two reads, `UsersModule` imported, `toAuditEvent` (moved from `admin`).
- `workspaces`, `members`, `invites` services record; `workspaces` gains the controller, DTO and
  docs of the read; the three modules import `AuditModule`.
- Tests: `tests/e2e/workspace-audit/` (the read, isolation, every event), the fake gets `details`,
  `tests/integration/workspace-audit.integration.spec.ts` (PostgreSQL: events written by the real
  actions, the read, events of a deleted workspace kept), the account tests gain `details: null`.

## Tasks

Commits on `my-436-workspace-audit`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract and model.** The eleven types and `details` in the shared schemas, the migration,
   `record` with `workspaceId`, `details` and an optional target, the two reads, the admin read
   delegating (`feat:`; one commit, because the API typechecks only once the Prisma enum has the new
   values). Test first: the schema specs and the admin read tests with `details`.
3. **The read.** `GET /workspaces/:slug/audit` (`feat:`). Test first: e2e (owner, admin, member,
   guest, stranger, no token, order, paging, bad query, another workspace's events not listed,
   OpenAPI).
4. **Workspace events.** Created, renamed, slug changed, deleted, ownership transferred (`feat:`).
   Test first: e2e, including nothing written on failure and for a `PATCH` that changes nothing.
5. **Member events.** Role changed, removed, left (`feat:`). Test first: e2e.
6. **Invite events.** Created, revoked, used (`feat:`). Test first: e2e, including no token in a
   row; the integration spec on PostgreSQL goes in this commit, once every event exists.
7. **Docs.** The decision record and its index, `ai/rules/security.md`, `ai/map.md`, `README.md`
   (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3436, Postgres `atrium-pg-my-436`:
register an owner, an admin, a member and a stranger; create, rename, change the slug, invite, join,
change a role, remove, leave, transfer, delete a second workspace; then
`GET /workspaces/:slug/audit` as owner and admin (newest first, paging), as member, as stranger,
without a token, and with `page=0`, `pageSize=101`, `page=abc`.
