# Project rename, archive and delete

**Goal:** MY-492: `PATCH`, `archive`, `restore` and `DELETE` of a project, and the read-only rule of
an archived project for the writes of later modules. Behavior: the spec of the same name.

**Decisions:** none new; follows `zod-schemas-in-shared-package`, `api-layout-after-swoosh` and
`audit-event-details`.

## Choices made in this plan

The author's answers are in the issue («Решения автора», 2026-12-07); the rest is decided here.

- **Paths** (author): `POST .../archive` and `POST .../restore`, `200` with the project.
- **The archive check** (author): a method of `ProjectsService`, not a guard:
  `findForWrite(context, key)` returns the project row, `404` when the caller may not see it, `409`
  with the code `PROJECT_ARCHIVED` when it is archived. `open` and the other actions share one
  private lookup with it. The module exports the service, so the tasks, comments and time modules
  inject it. The check and the write are not one transaction: a project archived between the two
  accepts one last write; not worth a lock here.
- **The code** (author): `PROJECT_ARCHIVED` in `ERROR_CODE`, status `409`. A service gives a code
  other than the status default through `code` in the exception response, as `OWNER_CANNOT_LEAVE`
  does.
- **Rename** (author): an archived project is `409`; the key stays fixed
  (`updateProjectRequestSchema` has no `key`).
- **Delete** (author): owner only, `{ key }` in the body (`deleteProjectRequestSchema`), mismatch is
  `400` with `key: INVALID`, as the name for a workspace. Archived projects may be deleted. The
  foreign keys of later tables will cascade from the project, so "with all content" needs no code
  here.
- **Idempotent archive and restore** (mine; not in the issue): archiving an archived project, or
  restoring an active one, is `200` with the project and no event. No new error code, and a double
  click or a retry is harmless.
- **Audit.** `project_renamed`, `project_archived`, `project_restored`, `project_deleted`: four
  values of the Prisma enum (one migration, appended after `project_created`), `AUDIT_EVENT_TYPE`,
  and for the web its typed icon map and both locales. `details` as in the spec; no `targetId`. A
  description-only change writes no event (as a workspace's slug and name only).
- **Shared files.** Other branches edit the same files (MY-493: the projects module,
  `AUDIT_EVENT_TYPE`, the enum; MY-497: project creation). New entries are appended, nothing is
  reordered.

## Layout

- `packages/shared`: `PROJECT_ARCHIVED`; four `AUDIT_EVENT_TYPE` values;
  `updateProjectRequestSchema`, `deleteProjectRequestSchema` and their types, exported from the
  entry.
- `apps/api/prisma`: the enum values and one migration `audit_project_events`; no table change.
- `apps/api/src/modules/projects`: controller routes, service methods (`update`, `archive`,
  `restore`, `delete`, `findForWrite`), DTOs, Swagger decorators, messages;
  `exports: [ProjectsService]`.
- `apps/web`: the four icons and texts of the audit log.
- Tests: `tests/e2e/projects/` (`update`, `archive`, `delete`; `findForWrite` is tested through the
  rename of an archived project, its only caller for now),
  `tests/integration/projects/manage.integration.spec.ts` (rename, archive and delete on PostgreSQL,
  key reuse; its own file so the older spec stays under 400 lines).
- Docs: README (endpoints, events), `ai/map/api.md` (module row), `ai/rules/api.md` (the code and
  the archive check), the two indexes of `ai/superpowers/`.

## Tasks

Commits on `my-492-project-archive`; each one with its tests, the whole suite green.

1. `docs:` this spec and plan.
2. `feat:` the shared contract and the enum (schemas, `PROJECT_ARCHIVED`, four event types,
   migration, web icons and texts), with the unit tests.
3. `feat:` `findForWrite`, `PATCH` rename and `archive` / `restore`, with e2e and integration tests
   (roles, `409`, `404` isolation, events).
4. `feat:` `DELETE`, with its tests (owner only, key confirmation, key reuse, events kept).
5. `docs:` README, map, rules.

## Verification

The six checks of `AGENTS.md`; integration tests on my own container (`atrium-pg-my-492`, port
55620); a manual curl pass on port 3620: every route, happy path and `400`, `401`, `403`, `404`, a
foreign workspace, `409 PROJECT_ARCHIVED`, a key reused after the delete, the audit log of the
workspace.
