# Notifications from task and access events

**Goal:** MY-591. The events of tasks, comments, guests and invites become notifications through a
BullMQ queue, and each one reaches the open tab of its recipient. The behavior is in
`specs/2026-12-16-my-591-notifications-from-events.md`.

**Decisions:** a new record `notifications-through-a-queue` (this change): notifications are their
own backlog stage (chat is an idea, `chat-and-calls-are-ideas`), are made by a job of the `notify`
queue, and collapse in the API. It follows `internal-events-through-event-emitter` (the listener
hands its work to a queue), `bullmq-job-schedulers-over-nest-schedule` (the queue conventions),
`realtime-events-after-saving` and `notifications-deleted-on-access-loss` (a recipient is checked
once, at creation; the row is removed when access goes).

## Author's answers (issue, 2026-12-16)

1. Collapsing is in the API, no `groupKey` column: an unread notification of the same type about the
   same task is updated (time, last actor, `data.count`), no new row, the counter does not grow.
2. Idempotency is a deterministic BullMQ `jobId` built from the event (type, object id, event
   stamp), no unique column.
3. `notification:created` is declared in `packages/shared` among the realtime events (MY-592
   declares the same name in parallel).

## Design

- **Shared.** `NOTIFICATION_TYPE` gets `task_commented`, `project_guest_added`, `invite_accepted`; a
  migration `ALTER TYPE "notification_type" ADD VALUE` for each and the same values in the Prisma
  enum. `SOCKET_EVENT.NOTIFICATION_CREATED = 'notification:created'` and
  `notificationCreatedEventSchema` (`{ id, type }`) with its type, in `realtime/`.
- **Facts on the bus** (owner modules, emitted after the commit):
  - `TaskUpdatedPayload` and `TaskMovedPayload` gain `actorId`, `priorStatusId`, `priorAssigneeId`
    (from the `prior` row the services already read); `task.created` already carries the task with
    `creatorId` and `assigneeId`.
  - `project.guest-added` (`PROJECT_GUEST_BUS_EVENT.ADDED`, `ProjectGuestAddedPayload`: workspace,
    project, guest, actor, the time the guest row was made), `emit`.
  - `invite.accepted` (`INVITE_BUS_EVENT.ACCEPTED`, `InviteAcceptedPayload`: invite, workspace, the
    person who joined, role), `emit`, only when a new membership was made, after the transaction;
    exported from `invites/index.ts`.
- **Queue** `notify` (`NOTIFY_QUEUE`), the job name is the notification type.
  `NotificationsQueueModule` (`registerQueue`, processor, services) is imported by
  `NotificationsListenersModule`. The default job options (3 attempts, exponential backoff, kept-job
  limits) come from `common/queue`.
- **Listeners** in `notifications/listeners/`: `TaskNotificationsListener` (`task.created`,
  `task.updated`, `task.moved`), `TaskCommentNotificationsListener` (`comment.created`),
  `InviteNotificationsListener` (`invite.accepted`); `ProjectGuestNotificationsListener` gains
  `project.guest-added`. A listener reads nothing: it takes the ids and the event stamp from the
  payload and calls `NotificationsQueueService.enqueue(name, data, idParts)`, which adds the job
  with `jobId = name_part_part` (the ids and the event time in milliseconds: BullMQ forbids `:` in
  an id) and does not await it (`void`, a failure is logged as a warning): a request never waits for
  Redis. Because the listeners return at once, the bus events stay `emit` / `emitAsync` as they are.
- **Processor** `NotificationsProcessor` (`@Processor(NOTIFY_QUEUE)`, like `MaintenanceProcessor`):
  switches on `job.name`, calls `NotificationsDispatchService`, logs a failed attempt. The job type
  is a union keyed by name (`NotifyJob`), so each case sees its own data.
- **Dispatch** `NotificationsDispatchService`, one method per type: it asks the owner services,
  never Prisma: `TasksReadService.findNotificationTarget(taskId)` (the task, its project, its
  workspace, assignee, creator; `null` for a missing or trashed task, then nothing is made),
  `WorkspaceAccessService.findProjectViewerIds(workspaceId, projectId)` (who may open the project)
  and the new `findEditorIds(workspaceId)` (`owner` and `admin`, a query of the leaf's own
  repository). Pure helpers in `notifications.utils.ts` pick the recipients (the candidates without
  the actor and without duplicates, then the viewers).
- **Writing and collapsing** `NotificationsService.publish(inputs)`: in one `runTransaction`, for
  the task notifications it reads the unread rows of the same type and task for the recipients
  (`findUnreadOfTask`), updates each of them (`collapseInto`: `updateMany` on `readAt: null`, so a
  row that was read in between falls through to a new one) and inserts the rest with one
  `createManyAndReturn`. After the commit it emits the bus event `notification.created`
  (`NOTIFICATION_BUS_EVENT.CREATED`, `{ userId, id, type }`) for every touched row. The repository
  holds only the Prisma calls.
- **Delivery.** `NotificationListener` in `realtime/listeners/` sends
  `SOCKET_EVENT.NOTIFICATION_CREATED` to `toUserRoom(userId)`; only the realtime module touches
  sockets, so the notifications module emits a bus event, as the architecture rule says.
- **Failure.** A retry of a job after the rows were written finds the unread row again and would
  count twice, so the realtime emit (which never throws) is the last step and nothing after the
  transaction can fail the job.
- **Demo seed.** The seed runs the whole `AppModule`, so the story's own assignments, comments and
  moves already make jobs. A `notifications` scenario, after `diplomaProject` and before `past`,
  waits until the `notify` queue is empty (`NotificationsQueueService.whenIdle`: the adds in flight,
  then the counts), deletes the notifications of the demo workspaces
  (`NotificationsService.deleteOfWorkspaces`), then through the services makes one task: created
  with an assignee, two comments (collapsed), a move; waits again and reads the assignment of the
  assignee. The access types are not in the demo (a join or a guest would change the counts of the
  story). `pnpm demo:seed` needs Redis. The seed integration spec starts its app with real queues.
- **Tests support.** `withoutQueues` also fakes the `notify` queue and its processor;
  `getFakeQueue(app, name)` takes the queue name.
- **Not touched:** the web app, the `GET /admin/jobs` list (`notify` has no scheduler),
  `JOB_QUEUE_NAMES`.

## Steps (each is a commit)

1. `docs:` this plan and the spec.
2. `feat:` the new types and the `notification:created` event in `@atrium/shared`, the enum
   migration, with the schema specs written first.
3. `feat:` the facts on the bus: `actorId` and the prior values in the task payloads,
   `project.guest-added`, `invite.accepted`, with the e2e bus specs written first.
4. `feat:` `NotificationsService.publish` with the collapsing and the bus event
   `notification.created`, and its delivery to the user room, with the unit and integration specs
   written first.
5. `feat:` the queue: producer, listeners, processor, dispatch, recipients and the isolation of a
   guest, with the unit specs and the integration spec (an action over HTTP, then the counter and
   the list through the worker) written first.
6. `feat:` the demo seed scenario, with the extended seed integration spec written first.
7. `docs:` the decision record and its index line, README, the maps, the plan and spec indexes.

## Tests (written first, seen red)

- Shared: the three types in the notification schema, `notificationCreatedEventSchema` accepts
  `{ id, type }` and rejects an unknown type.
- E2E on the fake database: each new or changed bus payload (`task.updated`, `task.moved`,
  `project.guest-added`, `invite.accepted`) and its silence when nothing changed (an update without
  a new assignee or status, an invite that was already used by a member).
- Unit, listeners: what job each event adds and its `jobId`; nothing for a task without an assignee,
  an unchanged assignee or status (a self-assignment is dropped later, by the dispatch); a queue
  that rejects is logged and does not fail the listener. Unit, recipients utils. Unit, dispatch with
  mocked owners: assignee excluded as actor, creator and assignee once, guest outside the project
  dropped, trashed task makes nothing, owners and admins for an accepted invite. Unit, processor:
  dispatch by name, unknown name rejects.
- Integration on PostgreSQL and Redis, the real worker: the cases of the issue over HTTP (assign,
  comment and the second comment collapsing, a read notification not reused, guest isolation, a
  trashed task, invite accepted for owner and admin but not member), the idempotent `jobId`,
  `notification:created` received on the socket of the recipient and not of the actor.
- Seed integration: the scenario leaves five notifications of one task for two demo people, one of
  them read, and the reset still gives five.

## Verification

- The checks of `AGENTS.md`; `prisma migrate deploy` and the API integration suite on a throwaway
  PostgreSQL (15791) and Redis (16791).
- By hand with curl on port 3791 after `pnpm demo:seed --reset`: assign, comment twice, a status
  change, a guest on another project, an accepted invite; the counters and lists of each person.
