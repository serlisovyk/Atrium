# Notification preferences by type

**Goal:** MY-595. A user turns a notification type off; the `notify` job then skips them for that
type. Spec: `../specs/2026-12-21-my-595-notification-preferences.md`. Follows
`notifications-through-a-queue`, `api-subfeatures-in-the-parent-folder`,
`repository-per-module-and-method-names-by-layer`.

## Storage: table or array (decided by the author, 2026-12-21: the table)

|                        | Table `notification_preferences` (`userId`, `type`, key of the pair)       | Array `disabledNotificationTypes` in `User`                            |
| ---------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Reading for a job      | one `findMany` over `userId in (...) and type = ?` on the key              | the user rows of the recipients, then a filter in code                 |
| Writing the whole list | delete + `createMany` in one transaction                                   | one `update`                                                           |
| A new or renamed type  | an enum value in `notification_type` (already shared with `notifications`) | an enum array column: the same, but values removed by a recreated type |
| Cascade on user delete | `ON DELETE CASCADE`                                                        | the row itself                                                         |
| Cost                   | one model, one migration                                                   | a column on a table that every request reads                           |

The author chose the table: `User` stays the identity row, and the rows are only the disabled types,
so «all on» costs nothing and needs no backfill.

## Design

- **Model** `NotificationPreference` (`prisma/models/notification-preference.prisma`): `userId`,
  `type` (`NOTIFICATION_TYPE`), `createdAt`; `@@id([userId, type])`; `user` with
  `onDelete: Cascade`; the key starts with `userId`, so no more index. A row means «off». Migration
  `create_notification_preferences`: only `CREATE TABLE`, nothing to backfill (every type is on by
  default).
- **Module** `notifications/preferences/` (a sub-feature of the owner of the notification model),
  its own `NotificationPreferencesModule`: controller at `account/notification-preferences` (the
  path of the task; the module owns the model, not `identity/account`), swagger, service,
  repository, types and constants. The service: `list(userId)` → every type with `enabled`;
  `replace(userId, items)` → delete the rows of the user and create the disabled ones in
  `runTransaction`, answers `list`; `findEnabledUserIds(type, userIds)` for the queue.
  `NotificationsModule` imports it.
- **Contract** in `packages/shared/src/notifications`: `notificationPreferenceSchema` (`type`,
  `enabled`), `notificationPreferencesResponseSchema`, `updateNotificationPreferencesRequestSchema`
  (the same `items`; unknown type and a type twice fail), the `z.infer` types, specs first.
- **Queue**: `NotificationsDispatchService` filters the recipients of every type after the access
  check (`notifyAboutTask`, `notifyProjectGuestAdded`, `notifyInviteAccepted`) through one private
  method, so the author drop and the access check stay as they are and an empty list publishes
  nothing.
- **Tests**: the routes and the queue are integration specs on PostgreSQL, like every notification
  spec: no e2e, so no fake Prisma entry (nothing in the fake app reaches the table).

## Forks found

1. **`PUT` body**: the whole list is replaced, so a type missing from the body is **enabled**, not
   «unchanged». Recommendation: this (idempotent, the web screen always sends all types), and
   unknown or repeated types are `400`. The other reading (missing = unchanged) makes `PUT` a patch.
2. **Filtering place**: in the dispatch service (the task says «обработчик очереди пропускает»), not
   in `NotificationsService.publish`, which stays type-blind.
3. **Existing rows** are not touched when a type is turned off: they stay in the list.

## Steps (test first, each with its code)

1. `feat:` shared schemas and types, their spec; `pnpm --filter @atrium/shared build`.
2. `feat:` the model, the migration, the integration spec of the two routes (`200` default all on,
   `PUT` then `GET`, replace semantics, `400` unknown / repeated / not boolean, `401`, two users
   apart) with the module, controller, swagger, service and repository.
3. `feat:` the dispatch filter: a unit spec of the dispatch service (disabled `task_status_changed`
   creates nothing, `comment_mention` still does, one recipient of two off, `invite_accepted` can be
   off) and an integration spec on a real database (the done-when: B turns «status» off, a status
   change makes no row, a mention makes one).
4. `docs:` `ai/map/api/folders/base.md`, `ai/map/api/models.md`, the notification decision gets a
   line, the two archive READMEs; no README change if the notifications are not listed there.

## Verification

- `pnpm verify`; the migration on a database with rows and on an empty one, the drift check.
- curl: `GET`, `PUT`, `PUT` with an unknown type, a repeated one, a missing `items`, no token; then
  a status change with the type off and a mention (the queue needs Redis: the own containers of the
  task).
- `pnpm --filter @atrium/api test:integration:affected`.

## As built

The plan held. The routes and the queue are integration specs (no e2e, no fake Prisma entry); the
filter is `NotificationPreferencesService.findEnabledUserIds`, called by the dispatch service for
every type.
