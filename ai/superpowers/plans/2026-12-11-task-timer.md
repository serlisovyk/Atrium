# Task timer

**Goal:** MY-531: one timer per person on a task: start, current, stop; a stop logs a time entry.
Behavior is in `../specs/2026-12-11-task-timer.md`.

**Decisions:** `model-owner-services`, `api-subfeatures-in-the-parent-folder`,
`time-is-kept-per-person-by-client-day`, `realtime-events-after-saving`,
`task-feed-resolves-ids-on-read`, `leaf-access-services`, `prisma-orm`,
`zod-schemas-in-shared-package`.

## Author's answers (issue, 2026-12-11)

1. A forgotten timer has no limit and no cut for now. `stop-forgotten-timers` (older than 12 hours)
   arrives with the queues in MY-565: no queue, no cron here.

## Choices made in this plan (nothing was left "to decide in the plan")

- **Two modules, as for time entries.** `tracker/task-timers` (`TaskTimersModule`,
  `TaskTimersService`) owns the `taskTimer` model, has no routes and needs only Prisma,
  `TimeEntriesModule`, `RealtimeModule` and `UsersModule`; `ProjectsModule`, `WorkspacesModule`
  (members) and `TasksModule` import it to stop or discard timers. The routes and the access checks
  live in `tracker/tasks/timer` (`TaskTimerModule`), which imports `TasksModule`, like
  `tasks/time-entries`. One module with both would be a cycle.
- **The day is sent on start.** The server has no time zone
  (`time-is-kept-per-person-by-client-day`), and a stop may come from the server (an archive) long
  after the client's day changed, so the timer row keeps the `date` the client sent at start and the
  stop uses it. The issue's "start time" is `startedAt`; `date` is the one addition.
- **Routes.** The current timer and the stop are not tied to a workspace (one timer across all of
  them): `GET /timer` and `POST /timer/stop`; the start is under the task, so the membership guard,
  the project lookup and the `404` isolation are the same as for entries. A stop of nothing is
  `404`, as another tab may have stopped it. Starting twice on one task is a no-op with `200`; the
  start is an action, not a creation, so it is `200` throughout.
- **Rights** are those of an entry: `canLogTime` moves from `tasks/time-entries` to `tasks.utils`
  next to `canMoveTask`, and `findForWrite` gives the `409` on an archived project.
- **No limit.** `minutes` is not capped at 1440 on a stop (the author's answer); the request schemas
  of a manual entry keep their limit. `timeEntrySchema` has no maximum, so the answer is valid.
- **Presenting an entry.** `present` and `presentMany` (an entry with its author) move from
  `tasks/time-entries` to the owner `tracker/time-entries`, so the timer module can build the
  `time-entry:created` payload without importing a route module; `TimeEntriesService.create` takes
  the caller's transaction as an optional last parameter (`model-owner-services`).
- **Stopping.** `TaskTimersService` in one transaction deletes the row by id (a count of 0 means
  another request got there first: no entry) and creates the entry when the minutes are 1 or more;
  after the commit it sends `timer:stopped` to the user and `time-entry:created` to the project. A
  stop the server causes is two steps: `closeInProject`, `closeOfUserInWorkspace` and
  `closeOfUserInProject` (with the caller's transaction client) close the timers inside the archive
  or removal transaction and return them; `announceStops` runs after the commit and after the revoke
  of the sockets, so a failed stop undoes the whole change instead of leaving it half done.
- **A start at once.** Two starts by one person hit the unique `userId`; `start` retries once (a
  re-read gives a no-op or a normal switch) and answers `409` `CONFLICT` if it still conflicts. An
  upsert would lose the old entry.
- **Discard.** A deleted task or project takes its timer rows with it (`onDelete: Cascade`); the
  owner only says whom to tell: `findOnTasks` and `findInProject` read the owners before the delete
  and `publishDiscarded` sends `timer:stopped` with a `null` entry after it.
- **Events** go to the personal room through `RealtimeService.toUser` with no `originId`: the tab
  that asked must learn of a stop caused by its own request too (the archive). Schemas in
  `@atrium/shared` (`timer:started`, `timer:stopped`).
- **User account.** `userId` is unique and has a foreign key with `onDelete: Cascade` (a removed
  account has no timer); unlike an entry's author it is never shown after the person is gone.
- **Role change to guest** stops the timer too: access to every project goes, as it does on a
  removal.
- **Not handled:** deleting a whole workspace (the rows cascade, the tabs learn it on the next read
  of `GET /timer`).

## Changes

- `packages/shared`: topic `timers` (schemas: timer, start request, responses; types), the two
  socket events and their event schemas.
- `apps/api`: Prisma `TaskTimer` and its migration; module `tracker/task-timers` (owner);
  `tracker/tasks/timer` (routes); `ProjectsService` (archive, delete), `MembersService` (remove,
  leave, role to guest), `ProjectGuestsService.remove`, `TasksService.remove` call the owner; the
  fake Prisma gets the model.
- Docs: `README.md`, `ai/map/api/folders.md`, `ai/map/api/models.md`, `ai/map/packages.md`, and the
  decision `one-timer-per-person` with its line in the index.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `refactor:` `toTimeEntry` to the `time-entries` owner, `canLogTime` to `tasks.utils` (tests stay
   green).
3. `feat:` the timer: model, migration, owner service, start, current and stop, events, schemas.
4. `feat:` a timer stopped and saved on archive, on removing or leaving a member, on a role change
   to guest and on removing a project guest.
5. `feat:` a timer discarded with its task or project, with the event.
6. `docs:` README, maps, the decision.

## Verification

The six checks, the integration tests on `atrium-pg-my-531` (15131) and `atrium-redis-my-531`
(16131), and the Manual API check on port 3131: the done-when scenario (a member starts a timer on
one task, five minutes later on another: the first task has a 5 minute entry, the timer runs on the
second) and the error cases (400, 401, 403 for a guest, 404 for a foreign task and for stopping
nothing, 409 archived).
