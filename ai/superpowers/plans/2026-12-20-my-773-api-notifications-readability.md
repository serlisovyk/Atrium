# API: readability of notifications, realtime, saved and timers

**Goal:** MY-773. Small style fixes in `activity/notifications`, `activity/saved`,
`platform/realtime` and `tracker/task-timers` (+ its listener). Behavior stays the same: a refactor,
no spec.

## What `main` looks like now (the task's line numbers are stale)

MY-737 and MY-767 reshaped the code since the task was written:

- `NotificationsService.collapse` has no `await` inside `&&` any more; what remains is the loop's
  `if … else { remaining.push }` (`tryCollapse` no longer exists).
- `realtime.gateway.ts` keeps its queue in a `WeakMap<AuthSocket, Promise<void>>`, not a `Map`.
- The timer service is `tracker/task-timers/task-timers.service.ts` (322 lines); the controller side
  is `tracker/tasks/timer/`.

## Decisions of the author (2026-12-20)

- **Socket job queue:** `run.catch(ignoreError)` with a named function. The queue is a `WeakMap`
  keyed by the socket, so its entry cannot outlive the socket (it is collected with it): there is no
  `Map` to clean in `disconnect`, the `WeakMap` stays. Its value type becomes `Promise<unknown>`.
- **`NotificationsService.create`:** removed (only a test called it, `repository.insert` goes with
  it if nothing else uses it). The test makes its notification through `publish` (the real path of
  the listeners) and reads the id from the list.

## Changes (each a `refactor:` commit with its tests)

1. **Notification collapse loop.** The loop of `collapse` is
   `if (row && collapsedIds.has(row.id)) { push; continue }` then `remaining.push(input)`. No
   behavior change; the existing unit and integration specs cover it. `cursor ? decode : undefined`
   becomes a guard function in the utils; the `map` in `return` of `list` and of `saved.list` goes
   into a `const`; `readCount` stops being exported; the public `removeOf*` methods move above the
   private ones; `NotificationsService.create` goes (the integration test goes through `publish`);
   `adding` in the queue service is renamed.
2. **Timer stop source.** `TIMER_STOP_SOURCE = { REQUEST, SERVER } as const` in
   `task-timers.constants.ts`, `StopSource` derived from it, exported through the module `index.ts`;
   the service and `task-timer.listener.ts` use it. The unit specs use the constant too. If the
   service is still over ~300 lines, pure mapping moves into `task-timers.utils.ts`; a split by
   scenario into a second service is not done: `announceStops` / `announceDiscarded` are called from
   files of the parallel tasks (members, projects, guests, trash), so it would change them.
3. **Realtime.** `run.catch(ignoreError)` as above; Socket.IO event names (`'disconnect'`,
   `'disconnecting'`) become `SOCKET_IO_EVENT` and the room separator `ROOM_SEPARATOR` in
   `realtime.constants.ts`; `realtime.utils.ts` loses `return undefined`; the `if/else` of
   `authenticate` becomes an early `return`.

One `docs:` commit last: `ai/skills/self-review.md` (no `await` inside `&&` / `||` / `??`; a
comparison with a string literal is a constant), `ai/rules/style/general.md` (public methods of a
class above the private ones), `ai/map/` only if a name it lists changed, this plan's line in
`plans/README.md`.

## Verification

Specs of notifications, saved, realtime and task-timers stay green with the same count or more (a
unit test for the new guard in the utils is seen red first). By hand on my own Postgres and Redis:
notifications list / read / read-all, saved items, start and stop of a timer, with errors
(validation, 401, 404, another person's record); the realtime integration specs for socket events.
`test:integration`, then `pnpm verify` once, last.

## As built

- The timer service stays one service (309 lines): `toTimeEntryInputs` and `toStoppedPayload` moved
  to the utils (unit tests first), the one-line `findRow` wrapper went; `NewTimeEntry` is exported
  from the `time-entries` index for the util's return type.
- `readCount` is private; its cases are tested through `toCollapsedData`. `toBeforePosition` is the
  cursor guard. `ignoreError` is `return` in a function body (the no-comments rule and the
  empty-function lint rule leave nothing else). A new `realtime.gateway.spec.ts` covers the queue
  after a failed task and the refused token.
- `adding` in the queue service no longer exists on `main` (MY-767), nothing to rename.
