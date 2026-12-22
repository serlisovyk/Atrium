# Task comments

**Goal:** MY-516: the table, the endpoints and the realtime events of task comments. Behavior is in
`../specs/2026-12-09-task-comments.md`.

**Decisions:** `zod-schemas-in-shared-package`, `prisma-orm`, `realtime-events-after-saving`,
`task-history-apart-from-audit` (the author as a plain `uuid`).

## Author's answers (issue, 2026-12-09)

- The text is at most 10 000 characters: a constant in `packages/shared`.
- The list is paged with `page` and `pageSize` (default 50) like the audit log; oldest first.
- Deleting is permanent: no placeholder, no soft delete.
- The author is `authorId` with no foreign key, like `actorId` of `TaskEvent`.

## Choices made in this plan

No open question: everything below follows a rule or a record, or is the smallest reading of the
issue.

- **Table** `task_comments`: `id` (uuid v7), `task_id` (foreign key, `ON DELETE CASCADE`),
  `author_id` (plain `uuid`), `body` (`text`), `created_at`, `edited_at` (nullable). Index
  `(task_id, created_at, id)`, the order of the list. The "edited" mark is `editedAt`, not a
  boolean: the web can show when. There is no `updatedAt`: `editedAt` is the only change time anyone
  reads.
- **Module** `task-comments` (controller, service, DTOs, swagger, constants, utils), nested route
  `tasks/:number/comments`. It uses `ProjectsService.findVisible` for reads and `findForWrite` for
  writes (guest only in their projects, `404` otherwise, `409` for an archive), then finds the task
  by `projectId` and `number`, and the comment by `id` and `taskId`: nothing is looked up by a bare
  id.
- **Roles.** `@WorkspaceMember()` with no roles: a guest comments. Edit: the author. Delete: the
  author, or owner or admin. Others get `403` (they can see the comment).
- **Same text is a no-op** (nothing changed, nothing sent), per "An event after saving".
- **Pages**: `TASK_COMMENTS_PAGE_SIZE_DEFAULT` 50, `..._MAX` 100, `TASK_COMMENTS_PAGE_MAX` 10 000,
  the audit log's numbers except for the default.
- **Events** `comment:created`, `comment:updated`, `comment:deleted` in `SOCKET_EVENT`, schemas in
  `packages/shared/src/realtime`, the typed payloads in `realtime.types.ts` (`ProjectEventData`).
- **Delete** is `deleteMany` by id and task and sends only when a row went; the update is an
  `update` by id and task inside the author check, as the tasks service does.

## Changes

- `packages/shared/src/tasks`: constants (limits), `task-comment.schemas.ts` (comment, params, list
  query, create and update body, responses), types; `realtime`: names, three event schemas, types.
- `apps/api`: the Prisma model and migration, `modules/task-comments`, registered in `AppModule`;
  `RealtimeModule` events typed.
- Docs: `README.md` (endpoints), `ai/map/api.md`, `ai/map/packages.md`, `ai/rules/api.md` only if a
  line went stale.

## Tests (first, seen red)

- Shared: the schemas accept a real payload and reject an empty or too long text, a bad page, a bad
  id.
- E2E on the fake database: create, list (order, paging, empty page), edit (the mark, no-op),
  delete, for each role; `403` for a foreign edit and for a member's foreign delete; the guest in
  and out of their project; `409` for an archive on every write and `200` on the read; `404` for a
  foreign workspace, an unknown task, an unknown comment and a comment of another task; `400` and
  `401`.
- Integration on PostgreSQL: the whole flow, the cascade from the task, paging, and the room events
  (created, updated, deleted with the `originId`; nothing to another project; nothing for a no-op or
  a failed request).

## Verification

The six checks of `AGENTS.md`; the integration suite on my own containers; by hand against my own
server with curl and a socket client (every endpoint, the errors, the three roles and the guest).
