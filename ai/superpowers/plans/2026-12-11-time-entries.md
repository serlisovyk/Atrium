# Time entries

**Goal:** MY-530: manual time entries on a task (list, add, change, delete one's own) and the spent
sums in the task. Behavior is in `../specs/2026-12-11-time-entries.md`.

**Decisions:** `model-owner-services`, `api-subfeatures-in-the-parent-folder`,
`task-feed-resolves-ids-on-read`, `realtime-events-after-saving`, `leaf-access-services`,
`zod-schemas-in-shared-package`, `prisma-orm`.

## Author's answers (issue, 2026-12-07)

1. Time is kept per person: an entry has one author; a task, a team and a sprint are sums of
   entries.

## Choices made in this plan (nothing was left "to decide in the plan")

- **Two modules, because of a cycle.** `tracker/time-entries` (`TimeEntriesModule`,
  `TimeEntriesService`) owns the `timeEntry` model and has no routes: it needs nothing but Prisma,
  so `TasksModule` can import it and `TasksReadService` can ask it for the sums. The routes, the
  guest and own-entry checks and the events live in `tracker/tasks/time-entries`
  (`TaskTimeEntriesModule`), which imports `TasksModule` for the task lookup, the way
  `tasks/comments` and `tasks/feed` do. One module with both would be a cycle (`tasks` needs the
  sums, the routes need `tasks`).
- **The day is a client date.** `date` is a `@db.Date` column and an ISO date in the body, exactly
  like `today` of the task filters: the client knows its time zone, the server stores the day as
  sent. No `Date` arithmetic on the server.
- **Limits.** `minutes` 1 to 1440 (a day; a range is required by `ai/rules/api.md`), `note` up to
  500 characters. No limit on entries per task, no pagination: a person logs a few entries a day,
  and sprints, comments and labels of a task keep no page either. A future date is allowed (a client
  in a time zone ahead of the server's).
- **The author has no foreign key**, like `authorId` of a comment and `actorId` of an event: the
  answer resolves the name by account (`UsersService.findSummariesByIds`), so a removed member stays
  named. `null` when the account is gone.
- **Roles.** `TIME_ENTRY_EDITOR_ROLES` is not added: the guest is the only role with a special rule,
  so the service compares `context.role` with `WORKSPACE_ROLE.GUEST` the way `canMoveTask` does and
  the assignee with the caller. Reading is open to everyone who can open the project, like the
  comments and the feed (a guest sees the sum in the task and the events go to the project room
  anyway). Another person's entry is `403`, as another person's comment.
- **Sums.** `spentMinutes` and `spentWithSubtasksMinutes` are added to `taskSchema`, built by
  `toTask` next to `subtaskProgress`. `TasksReadService` asks the owner for `groupBy` sums of
  `minutes` by `taskId` over the ids of the presented tasks and of their subtasks (one `findMany` of
  `{ id, parentId }` on `task`, its own model) and adds them up per parent. A task without entries
  is `0`.
- **Events.** `time-entry:created|updated|deleted` in `SOCKET_EVENT`, schemas in `@atrium/shared`;
  no `task:updated` (the web refetches the task on a time event, `events-invalidate-the-cache`).
- **Deleting a task** cascades in the database (`onDelete: Cascade` on `taskId`, subtasks cascade
  from the parent already); the fake Prisma learns the same.
- **`toDateOnly`** exists in `tasks.utils` and `sprints.utils`: it moves to `@shared/utils` for the
  new module and the tasks; the sprints copy stays, to keep this change out of the sprints module.

## Changes

- `packages/shared`: topic `time-entries` (constants, schemas, types), `spentMinutes` and
  `spentWithSubtasksMinutes` in `taskSchema`, the three socket events and their schemas.
- `apps/api`: Prisma `TimeEntry` and its migration; module `time-entries` (owner);
  `tasks/time-entries` (routes); `tasks` (`toTask`, `TasksReadService`, `TasksModule` imports
  `TimeEntriesModule`); the fake Prisma gets the model and `_sum` in `groupBy`.
- `apps/web`: only what the contract change breaks (the `Task` fixtures).
- Docs: `README.md`, `ai/map/api/folders.md`, `ai/map/api/models.md`, `ai/map/packages.md`, and the
  decision `time-is-kept-per-person-by-client-day` with its line in the index.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` the spent sums in a task: model, migration, `TimeEntriesService.sumByTasks`,
   `spentMinutes` and `spentWithSubtasksMinutes` in the task answer and the schema (tested over rows
   seeded in the fake).
3. `feat:` the entries of a task: list, add, change, delete one's own, guest and archive rules,
   events.
4. `docs:` README, maps, the decision.

## Verification

The six checks, the integration tests on `atrium-pg-my-530` (15530) and `atrium-redis-my-530`
(16530), and the Manual API check on port 3530: the done-when scenario (a member adds 90 minutes to
a task and 30 to its subtask: the task shows 90 and 120, someone else's entry is `403`) and the
error cases.
