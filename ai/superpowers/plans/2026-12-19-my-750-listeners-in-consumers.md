# Event listeners inside the consumer modules

**Goal:** MY-750. `RealtimeListenersModule`, `NotificationsListenersModule`, `SavedListenersModule`
and `TaskWatchersListenersModule` go; each consumer module registers its own listeners, and
`AppModule` imports only the consumer modules. Behavior does not change, so there is no spec.

## Why they were separate, and what changed

The split came from plan `2026-12-15-my-574-event-bus.md`: the tracker modules imported
`RealtimeModule`, so `RealtimeModule` could not import `TasksModule` (the listeners need
`TasksReadService`). Since MY-575 no tracker module imports `RealtimeModule`: ESLint
`no-restricted-imports` allows only `modules/realtime` and `AppModule` to import it. The reason is
gone; the same holds for the other three consumers (checked below).

## Import graph (checked)

Nest `imports` edges that matter:

- `TasksModule` → `SavedModule`, `TaskWatchersModule`, `ProjectAccessModule`, `UsersModule`, the
  tracker leaf modules. `ProjectsModule` → `SavedModule`.
- `RealtimeModule` → `JwtModule`, `SessionsModule`, `UsersModule`, `ProjectAccessModule`.
- `NotificationsQueueModule` → `NotificationsModule`, `TasksModule`, `TaskWatchersModule`;
  `NotificationsModule` → nothing.
- Nothing imports `NotificationsModule`, `NotificationsQueueModule` or `RealtimeModule` except
  `AppModule`.

The Nest module graph has no cycle in any merge below. The **file** graph has one, found when the
merge was tried (a throwaway script over the imports had missed it): `saved.module` → its member
listener → the `members` barrel → `members.module` → the `projects` barrel → `projects.module` → the
`saved` barrel. The decorator `@OnEvent(MEMBER_BUS_EVENT...)` runs when the class is defined, so the
constant was still `undefined` and the app did not start. Fix (the author's choice): the event names
are used by their source and by a consumer, so all 15 `*_BUS_EVENT` constants move to
`shared/constants/bus-events.constants.ts` (`@shared/constants`, which imports no module); every
importer goes through that barrel, the payload types stay in their modules, and no listener needs a
deep import.

## Recommendation per consumer

| Consumer                   | Listeners go into                 | New Nest import       | Cycle?                                                                                                                             |
| -------------------------- | --------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `saved/listeners`          | `SavedModule`                     | none                  | No. The listeners take `SavedService` only; the event names come from `@shared/constants`.                                         |
| `tasks/watchers/listeners` | `TaskWatchersModule`              | none                  | No. They take `TaskWatchersService` only. `TasksModule` imports `TaskWatchersModule`, and the listeners do not need `TasksModule`. |
| `realtime/listeners`       | `RealtimeModule`                  | `TasksModule`         | No. `TasksModule` does not reach `RealtimeModule` (the ESLint rule forbids every path to it).                                      |
| `notifications/listeners`  | `NotificationsModule` (variant A) | queue module folds in | Listeners need `NotificationsQueueService`, which `NotificationsQueueModule` owns, and that module imports `NotificationsModule`.  |

### The notifications module: question and answer

Author's answer (2026-12-19): **variant A**, the rest of the plan approved. The queue files stay
where they are (MY-761 moves them into a folder later).

`NotificationsModule` cannot import `NotificationsQueueModule` (it imports `NotificationsModule`: a
Nest cycle). Two ways out:

- **A (recommended): fold `NotificationsQueueModule` into `NotificationsModule`.** One module: the
  controller, the repository, the service, `BullModule.registerQueue`, the queue and dispatch
  services, the processor and the listeners; it imports `TasksModule` and `TaskWatchersModule`.
  Nothing else imports either module, so there is no cycle, and `AppModule` loses two imports and a
  module that only existed to dodge the old cycle. Costs: the module is larger, and
  `notifications-queue.module.ts` is deleted.
- **B: listeners into `NotificationsQueueModule`, `NotificationsModule` stays as it is.** A smaller
  diff, but `AppModule` would import `NotificationsQueueModule` (a name that says "queue", not "the
  consumer") and the `NotificationsModule` / queue split stays for no reason.

## Changes

1. `refactor:` the 15 bus event names move to `shared/constants`, importers (specs too) updated.
2. `refactor:` saved and task watchers: the four listener providers move into `SavedModule` and
   `TaskWatchersModule`; the two `*-listeners.module.ts` and their `listeners/index.ts` barrels go;
   `AppModule` drops the two imports. Listeners keep their folders.
3. `refactor:` realtime: the 14 listeners move into `RealtimeModule`, which imports `TasksModule`;
   `RealtimeListenersModule` and its barrel go; `AppModule` drops the import. `RealtimeService`
   stays exported only if something imports it from outside (nothing does: the export goes).
4. `refactor:` notifications, as answered.
5. `docs:` `ai/rules/architecture/api.md` ("Internal events": a listener lives in the consumer
   module itself; the root-module exception for `@modules/realtime` stays),
   `ai/skills/api-endpoint.md` (step 9), the maps in `ai/map/api/` if a module is named there.
   Decision `2026-12-15-internal-events-through-event-emitter` already says "listeners live with the
   consumer": no new record.

`AppModule` is also edited by MY-765 and MY-776: this branch touches only the listener-module lines;
whoever merges later rebases.

## Tests

A pure wiring change; the existing suites are the net: the unit specs of the listeners, and the
integration specs of realtime (socket events), notifications, saved and watchers, which fail when a
listener is no longer registered. If one of the four consumers has no integration spec that would
fail without its listener, a spec is added in the commit of that consumer, seen failing first (by
leaving the provider out), then green.

## Verification

- `AGENTS.md` "Verification" on the branch, and every commit builds and passes the tests on its own.
- `pnpm --filter @atrium/api test:integration` on throwaway Postgres and Redis (env of `ci.yml`, job
  `integration`).
- By hand (`ai/rules/testing/manual-api-check.md`): the API starts; an action that emits an event (a
  task update) reaches a socket client as `task:updated`; a comment that mentions a user creates a
  notification; losing access removes a saved item and a watcher row.

## Risk

The guard against a future cycle goes: if a source module ever imports a consumer module, Nest
reports a circular import at startup (and the integration suite fails), instead of the old split
hiding it. The ESLint rule on `@modules/realtime` stays and covers the one consumer that sources
reach most easily.
