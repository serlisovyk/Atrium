# Deadline reminders

**Goal:** MY-633. A daily job tells the assignee that the due date is tomorrow or has passed. Spec:
`../specs/2026-12-21-my-633-api-deadline-reminders.md`. Follows
`bullmq-job-schedulers-over-nest-schedule`, `repository-per-model-access-leaf`,
`notifications-through-a-queue`. Playbooks: `scheduled-job`, `prisma-migration`.

## Answers of the author (2026-12-21, final)

1. No assignee: no reminder. 2. 06:00 UTC, `maintenance` queue, «tomorrow» by UTC; **in phase 4 the
   job moves to the user's time zone**. 3. The mark is two nullable date fields on `Task` holding
   the reminded due date. 4. The types join the preferences (API of MY-595, screen of MY-598).
   Recurring tasks: no (2026-12-11).

## Design

- **Shared**: `TASK_DUE_SOON`, `TASK_OVERDUE` in `NOTIFICATION_TYPE`; the preference schemas derive
  from it. Spec first.
- **Schema**: `Task.dueSoonRemindedFor`, `Task.overdueRemindedFor` (`DateTime? @db.Date`),
  `@@index([dueDate])`, two enum values. One migration `add_deadline_reminders`; nothing to
  backfill: `null` means «not reminded», so tasks that are already overdue get one `task_overdue` on
  the first run, once.
- **Tasks side** `tracker/tasks/reminders/` (`TaskRemindersModule`, repository, service):
  `findDueSoon(date, take)`, `findOverdue(date, take)` (one query each, `dueDate` indexed, filters:
  assignee set, not in the trash, open status category, project not archived, mark empty or
  different from `dueDate`, compared with `lt`/`gt` on a field reference) and `markReminded(...)`: a
  raw `UPDATE ... SET x_reminded_for = due_date` so `updatedAt` is not touched.
- **Notifications side** `notifications/reminders/` (`NotificationRemindersModule`,
  `NotificationRemindersService`): `remindDueSoon(now)` and `remindOverdue(now)`: page through the
  tasks (batch 500), per project the assignees who see it (`findProjectViewerIds`) and have the type
  on (`findEnabledUserIds`), `publish` one batch (so `notification.created` goes to the room), then
  mark the whole page. Returns the counts. `NotificationsService` moves into a small
  `NotificationsCoreModule` (repository + service) that both `NotificationsModule` and the reminders
  module import, so the console script does not start the `notify` queue.
- **Maintenance**: job `deadline-reminders` (pattern `0 6 * * *`; the schedule service takes the
  pattern per job), `MaintenanceService.remindDeadlines()`, processor branch, `JobResult` with two
  counts, `runAll` includes it.
- **Web**: the two types in `NOTIFICATION_TEXT_TYPES`, icons (`CalendarClock`, `AlarmClockOff`), uk
  and en texts, the settings groups and labels. They are not collapsible.
- **No collapsing**: unlike the other task types, an unread reminder is never merged into a counter
  (`UNCOLLAPSED_NOTIFICATION_TYPES`): a new due date is a new row.

## Steps (test first)

1. `feat:` shared types + spec. 2. `feat:` model, migration, fake-prisma entries, tasks reminders
   module with unit specs. 3. `feat:` notifications reminders service, maintenance job, integration
   spec on PostgreSQL (done-when cases). 4. `feat:` web texts, icons, settings. 5. `docs:` map,
   README, plan README.

## Verification

`pnpm verify`; the migration on a database with rows and on an empty one, drift check; curl after a
manual `maintenance:run` (list, preferences, errors); `test:integration:affected`; the web in the
browser at desktop and 390 px, both schemes.

## As built

The plan held. The mark is written by raw SQL, so the fake Prisma got a branch for it and `not` on
dates. The reminders have no `notify` job: the maintenance job publishes through
`NotificationsService` directly.
