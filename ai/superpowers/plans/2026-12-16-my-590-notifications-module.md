# Notifications: the table and reading

**Goal:** MY-590. The `notifications` table, `NotificationsService.create` for other modules and
four endpoints that give a person their own notifications. The behavior is in
`specs/2026-12-16-my-590-notifications-module.md`.

## Author's answers (issue, 2026-12-16)

1. Access lost: the notifications are deleted at once by a bus listener on the existing
   `member.removed` (leaving included) and `project.guest-removed`; deleting a workspace or a
   project cleans up by cascade. Reading and the counter are plain indexed queries with no access
   check.
2. The page size is 20.
3. No auto-deletion of old read notifications in this task.

## Design

- **Model** `Notification` (`prisma/models/notification.prisma`, table `notifications`): `id` uuid
  v7, `userId` (`Cascade`), `type` (`NOTIFICATION_TYPE`), `actorId` (`SetNull`), `workspaceId`,
  `projectId`, `taskId` (nullable, `Cascade`), `data` `Json` default `{}`, `readAt`, `createdAt`.
  Indexes: `(userId, createdAt desc, id desc)` for the page, one each on the three object ids for
  the cascades and the clean-up, and the partial `(userId) WHERE read_at IS NULL` for the counter
  and the filter. Prisma cannot declare a partial index without the `partialIndexes` preview
  feature, so it is hand-written SQL at the end of the migration; `prisma migrate diff` of the
  schema against the migrated database stays empty (checked).
- **`NOTIFICATION_TYPE`.** The set belongs to MY-591. Here the enum holds `task_assigned` and
  `task_status_changed`: what the tests need and the two types the issue names. MY-591 extends it
  with `ALTER TYPE "notification_type" ADD VALUE` in its own migration, the same values in
  `NOTIFICATION_TYPE` of `@atrium/shared`, and the shape of `data` per type.
- **Shared** (`packages/shared/src/notifications`, a file per resource, `notifications.schemas.ts`):
  `notificationTypeSchema`, `notificationCursorSchema` (`<ISO time>_<uuid>`, like the task feed),
  `notificationsQuerySchema` (`cursor`, `unread` as the literal `'true'`),
  `notificationParamsSchema`, `notificationSchema`, `notificationsResponseSchema`,
  `unreadCountResponseSchema`; constants `NOTIFICATION_TYPE`, `NOTIFICATIONS_PAGE_SIZE` (20),
  `NOTIFICATION_CURSOR_SEPARATOR`; the types.
- **Module** `modules/notifications` (not in a group: it serves every module, like `audit`):
  `NotificationsModule`, `NotificationsController` (`notifications`, no workspace in the path: the
  notifications are personal), `NotificationsService`, `NotificationsRepository` (the owner of
  `notification`), `notifications.dto.ts`, `notifications.swagger.ts`, constants, types, utils.
- **Resolving on read** (decision `task-feed-resolves-ids-on-read`): the row is read with a nested
  `select` of the relations of its own model: the actor (`id`, `name`), the workspace, the project,
  the task with its project key. Nothing is copied into the row. A person is found by account, so
  `actor` is `null` only when the account is gone (`SetNull`); a task with `deletedAt` set is mapped
  to `null`. The mapper `toNotification` also parses `data` with a zod schema (an object), no cast.
- **Reading.** `findPage(userId, query)` asks for 21 rows by `(createdAt, id)` desc,
  `where userId [and readAt null] [and the cursor]`; the service returns 20 and `nextCursor` of the
  20th when there is a 21st. `countUnread(userId)`.
- **Marking.** `markRead(userId, id)`: `404` when no row has this id and this user (another person's
  id answers like a missing one), else an `updateMany` on `readAt: null` (so the first `readAt`
  stays). `markAllRead(userId)` is one `updateMany`.
- **Clean-up.** The repository has `deleteOfMember(userId, workspaceId)` and
  `deleteOfGuest(userId, projectId)` (`deleteMany`), the service one method each. The listeners
  `MemberNotificationsListener` (`member.removed`, and `member.role-changed` when `isAccessRevoked`:
  the event lists every project of the workspace, and a member made a guest is a guest of none, so
  the notifications of those projects go) and `ProjectGuestNotificationsListener` live in
  `notifications/listeners/`, in `NotificationsListenersModule` that imports `NotificationsModule`
  and is imported by `AppModule`: the consumer owns its listeners and the owners of the events
  (`workspaces`, `tracker`) never import it (`ai/rules/architecture/api.md`, Internal events, like
  `RealtimeListenersModule`). A listener takes the ids from the payload and calls the service. Both
  events are emitted with `emitAsync`, so the rows are gone before the response of the removal.
- **`create`.** `NotificationsService.create(input)` inserts a row and returns its id. No event is
  emitted and no endpoint exists; `NewNotification` is a union of a workspace-level, a project-level
  and a task-level shape, so `taskId` needs `projectId` and `workspaceId`, and `projectId` needs
  `workspaceId`, checked by `@ts-expect-error` lines in a unit spec; who calls it is MY-591. It is
  exported from `index.ts` with `NotificationsModule`.
- **Isolation.** Every query carries `userId` from the token; there is no route that takes a user
  id.
- **OpenAPI.** `ZodResponse` and the error responses (`400`, `401`, `404`) for each route in
  `notifications.swagger.ts`.
- **Decision record** `notifications-deleted-on-access-loss`: delete at the moment of the loss, not
  filter on read, and why.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the shared schemas and constants, with their unit spec written first.
3. `feat:` the model, the migration, `NotificationsService.create` and the four endpoints, with the
   integration spec written first: list newest first, the cursor, `unread=true`, the counter, read
   one, read all, the resolved names and the `null`s, `404` for another person's id, the other
   person's list, `401`, `400`.
4. `feat:` the listeners that delete the notifications of a removed member, a removed guest and a
   member made a guest, and the cascade of a deleted workspace and project, with their integration
   spec written first.
5. `docs:` README (endpoints), the API map and the model owner table, the decision record and its
   index line.

## Verification

- The checks of `AGENTS.md`; `prisma migrate deploy`, `prisma migrate diff` empty and the API
  integration suite on a throwaway PostgreSQL (port 15790) and Redis (16790).
- By hand with curl on port 3790 after `pnpm demo:seed --reset`: notifications made through the
  service, the list, the cursor, `unread=true`, the counter, read one, read all, another person's id
  `404`, no token `401`, a bad cursor `400`, and the removal of a member and of a guest through the
  API with their notifications gone.
