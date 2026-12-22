# Internal events: always `await emitAsync`

**Goal:** MY-749. Every internal event of the API is sent with
`await this.eventEmitter.emitAsync(...)` after the commit, so a response is returned only after its
listeners have run. No spec: no route, shape or error changes, only the moment the response leaves
(after the listeners, as it already did for `task.*` and the access events).

## Author's answers (issue, 2026-12-18)

1. Every internal event goes through `emitAsync`, awaited; the «emit when the listener sends at
   once» branch of the rule goes away.
2. `emit` on `EventEmitter2` is forbidden by ESLint (`no-restricted-syntax`) in `apps/api/src`.

## Analysis

- `emit` is still called in 28 places (labels, projects, sprints, statuses, task templates, timers,
  comments, time entries, invite link, notifications publish, project guest added). The listeners
  catch and log their own errors (`@OnEvent` suppresses them), so awaiting them cannot fail a
  request; it only moves the response after the listeners.
- `TaskCommentsService.announceMentions` is sync and called from `create` and `update`: it becomes
  `async` and is awaited.
- `NotificationsService.publish` emits one event per notification in a loop: `await` in the loop
  (the order of the notifications is kept, and the loop is short).
- Tests: unit specs mock `emit`, e2e and integration specs spy `bus.emit`; they move to `emitAsync`
  first (red), then the services change. `events.module.spec.ts` tests the bus itself (`emit` of the
  library): it stays.

## Steps

1. Update the specs that assert `emit` on the bus to `emitAsync` (seen failing), then replace every
   `emit` of the bus in `apps/api/src` with `await ...emitAsync`: one commit with the tests.
2. ESLint: a selector `NO_EVENT_EMITTER_EMIT` (`eventEmitter.emit(...)`) in the API source selector
   lists (`apiBase`, so every derived list has it); the block for all `apps/api/**` files (tests)
   keeps its own list. A check that the rule fires on a sample. One commit.
3. Docs (`docs:` commit): the «Internal events» rule in `ai/rules/architecture/api.md`, the events
   part of `ai/skills/api-endpoint.md`, the decision record of the bus if it names `emit`.

## Verification

The checks of `AGENTS.md`; the API integration suite on a throwaway Postgres (`atrium-749-pg`,
port 15660) and Redis (`atrium-749-redis`, port 16660), realtime and notifications especially; by
hand with curl (API on port 3660): a comment request returns after the watchers' notifications are
written, and a notification still arrives.
