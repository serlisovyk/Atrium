# API projects

**Goal:** MY-491: the `projects` table and `POST`, `GET` list and `GET` by key under
`/api/v1/workspaces/:slug/projects`. Behavior: the spec of the same name.

**Decisions:** none new; follows `zod-schemas-in-shared-package`, `prisma-orm`,
`api-layout-after-swoosh` and `audit-event-details`.

## Choices made in this plan

- **The taken key** (author, in the issue): `409` `CONFLICT` with the field error `key: KEY_TAKEN`,
  a new `FIELD_ERROR_CODE` beside `SLUG_TAKEN`. Raised from the unique-constraint error of
  `(workspace_id, key)` outside the transaction (an error aborts it in PostgreSQL), as the workspace
  slug does; no check-then-insert.
- **Key shape.** Strict `^[A-Z]{2,5}$`, no transform: a lowercase key is `INVALID`. The form shows
  the suggestion in capitals; the API stays a plain contract.
- **Key in the path.** `:key` is validated by the same schema, so `web` is `400`, not `404`
  (`ai/rules/api.md`: input failing its schema). A valid key that is not found, or not visible, is
  `404`.
- **Guest.** Owner, admin and member see all; the roles are a constant of the module
  (`PROJECT_FULL_ACCESS_ROLES`). A guest's list is empty and `GET :key` is `404` until MY-493 adds
  the guests of a project, which then changes the one `where` the service builds.
- **Audit.** `project_created`, new in the Prisma enum, `AUDIT_EVENT_TYPE` and the migration.
  `details` `{ projectId, name, key }`, no `targetId` (the target of an event is an account). The
  web audit icon map is `Record<AuditEventType, ...>` and the locales are typed, so the new type
  needs its icon entry and a text in `uk` and `en`, and `KEY_TAKEN` its field text, to keep
  `pnpm typecheck` green; nothing else of the web is in this issue.
- **Order of the list.** `created_at asc, id asc`: stable; the web groups active and archived
  itself.
- **Key suggestion.** Reuses `transliterate` of the slugs topic; lives in
  `projects/utils/to-project-key`. Rules in the spec.
- **Migration.** One migration: `projects`, the unique index, the workspace index, the cascade
  foreign key, the enum value. `description` is `NOT NULL DEFAULT ''`.

## Layout

- `packages/shared/src/projects/`: `constants`, `schemas` (`projectSchema`,
  `createProjectRequestSchema`, `projectParamsSchema`, `projectResponseSchema`,
  `projectsResponseSchema`), `types`, `utils/to-project-key`; `KEY_TAKEN`, `PROJECT_CREATED`;
  exports in `index.ts`.
- `apps/api/prisma/models/project.prisma`, the relation in `workspace.prisma`, the enum value in
  `audit-event.prisma`, one migration `create_projects`.
- `apps/api/src/modules/projects/`: module, controller, service, dto, swagger, constants, types,
  utils; added to `AppModule`.
- Tests: the fake Prisma gets a `project` model (unique `(workspaceId, key)`, deleted with its
  workspace); `tests/e2e/projects/`; `tests/integration/projects.integration.spec.ts` on PostgreSQL.
- Docs: README (feature line, endpoints, audit events), `ai/map/api.md`, `ai/map/packages.md`, the
  error codes list in `ai/rules/api.md`.

## Tasks

Commits on `my-491-projects-api`; each one with its tests, the whole suite green.

1. `docs:` this spec and plan.
2. `feat:` the shared contract: schemas, constants, `toProjectKey`, `KEY_TAKEN`, `project_created`
   (with the web icon and texts), with their unit tests.
3. `feat:` the model and migration, `POST` and its tests (e2e, integration: conflict, other
   workspace, role and stranger, audit event, cascade on workspace delete).
4. `feat:` `GET` list and `GET` by key and their tests (isolation, guest, archived, malformed key).
5. `docs:` README, maps and rules.

## Verification

The six checks of `AGENTS.md`; integration tests on my own container (`atrium-pg-my-491`, port
55491); a manual curl pass on port 3491: create, list, open, `409` for a repeat, the same key in a
second workspace, `400` malformed key and body, `401`, `403` for a member, `404` for a stranger, a
guest and an unknown key, the audit log of the workspace.
