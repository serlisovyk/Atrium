# Saved items: the table, the endpoints and `isSaved`

**Goal:** MY-599. The `saved_items` table, five endpoints and `isSaved` in the task and project
responses. The behavior is in `specs/2026-12-16-my-599-saved-items.md`.

## Author's answers (issue, 2026-12-16)

1. The task is named by its uuid in the path.
2. `GET /saved` returns the whole list, no cursor.
3. Access lost: the row is deleted at that moment by bus listeners, like the notifications; reading
   is a plain query.

## Design

- **Model** `SavedItem` (`prisma/models/saved-item.prisma`, table `saved_items`): `id` uuid v7,
  `userId` (`Cascade`), `taskId` and `projectId` (nullable, `Cascade`), `createdAt`.
  `@@unique([userId, taskId])`, `@@unique([userId, projectId])` (a `NULL` is never equal to another,
  so one person has one row per object whatever the other column holds), indexes on `taskId` and
  `projectId` for the cascades and the clean-up, and `(userId, createdAt desc, id desc)` for the
  list. The CHECK `num_nonnulls(task_id, project_id) = 1` is hand-written SQL at the end of the
  migration: Prisma cannot express it; `prisma migrate diff` stays empty. Separate keys instead of a
  pair "kind + id" so that the foreign keys delete the row with the object.
- **Shared** (`packages/shared/src/saved`): `SAVED_KIND` (`task`, `project`); `savedKindSchema`,
  `savedQuerySchema`, `savedTaskParamsSchema`, `savedProjectParamsSchema`, `savedItemSchema` (a
  discriminated union on `kind`), `savedResponseSchema`; the types. `isSaved` is added next to the
  existing schemas: `taskWithSavedSchema`, `projectWithSavedSchema`, used by `taskResponseSchema`,
  `tasksResponseSchema`, `taskDetailResponseSchema`, `projectResponseSchema` and
  `projectListItemSchema`. `taskSchema` and `projectSchema` are unchanged: the socket events and the
  search carry them.
- **Module** `modules/saved` (top level, like `notifications`: it serves the tracker and the
  workspaces): `SavedModule`, `SavedController` (`saved`, no workspace in the path), `SavedService`,
  `SavedRepository` (the owner of `savedItem`), `SavedTargetsRepository` (a leaf that reads `task`:
  only the query that finds an active task's project), dto, swagger, constants, types, utils.
- **Access on save.** The service asks the leaf `ProjectAccessService.canSee(userId, projectId)`;
  for a task it first reads the project id of the active task (`ACTIVE_TASK` from `tasks/active`).
  Any miss is one `404`. The insert is a `createMany` with `skipDuplicates`, so a repeat is a no-op
  and a race does not throw.
- **Reading.** One `findMany` by `userId` with a nested `select` of the task, its project and the
  workspace (`task-feed-resolves-ids-on-read`), sorted `(createdAt, id)` desc. `kind=task` adds
  `task: ACTIVE_TASK`, `kind=project` `projectId: { not: null }`, no `kind` the `OR` of both: a task
  in the trash is not listed (the architecture rule on `ACTIVE_TASK` in relation filters).
- **`isSaved`.** `SavedService.findSavedTaskIds(userId, ids)` and `findSavedProjectIds(userId, ids)`
  run one `findMany` and return a `Set`. `TasksReadService` (`open`, `list`, `markSaved` for create,
  change, move and restore) and `ProjectsService` call them once per request and set the flag after
  presenting; a new task or project is `false` with no query. `SavedModule` imports only
  `ProjectAccessModule`, so `TasksModule` and `ProjectsModule` can import it without a cycle.
- **Clean-up.** `deleteOfMember(userId, workspaceId)`, `deleteOfProjects(userId, projectIds)`,
  `deleteOfGuest(userId, projectId)`: one `deleteMany` each by a relation filter on the task's
  project or on the project. Listeners `MemberSavedListener` and `ProjectGuestSavedListener` in
  `saved/listeners/`, in `SavedListenersModule` imported by `AppModule`, the same shape as
  `notifications/listeners/`. No new decision: this applies
  `2026-12-16-notifications-deleted-on-access-loss` to a second table.
- **Isolation.** Every query carries `userId` from the token; no route takes a user id.
- **Demo seed.** A `saved` scenario after the project scenarios saves a few tasks and a project for
  the demo people through `SavedService`.
- **Fake Prisma** (`tests/support/fake-prisma`) gets a `savedItem` model with its relations, so e2e
  specs that fire the events still run.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` shared schemas and constants, with their spec written first.
3. `feat:` the model, the migration, the module and the five endpoints, with the integration spec
   written first: save, repeat, remove, the list with its fields and `kind`, newest first, the
   trashed task, another project `404`, another person's list, `401`, `400`, the CHECK, the cascade
   of a deleted task.
4. `feat:` `isSaved` in the task and project responses, test first (one query for a list).
5. `feat:` the listeners (removal, guest removal, demotion to a guest), test first.
6. `feat:` the demo scenario.
7. `docs:` README, the API map, the model owner table, the architecture rule's module list.

## Verification

- The checks of `AGENTS.md`; `prisma migrate deploy`, `prisma migrate diff` empty and the API
  integration suite on a throwaway PostgreSQL (port 15799) and Redis (16799).
- By hand with curl on port 3799 after `pnpm demo:seed --reset`: every endpoint, the repeat, the
  list and `kind`, `isSaved` in the task and project responses, `400`, `401`, another project `404`,
  a guest and a member removed with their rows gone.
