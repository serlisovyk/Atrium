# The Socket.IO Redis adapter is common infrastructure, set by `setupSocketAdapter`

Date: 2026-12-10 · Status: accepted

## Context

`socket-io-with-redis-adapter` put the adapter in `modules/realtime` and set it in `main.ts`. The adapter only
moves events between API instances through Redis pub/sub and knows no feature, and `main.ts` imported it from a
feature module. The e2e tests run without Redis, so the adapter cannot be set inside `setupApp`.

## Decision

- `RedisIoAdapter` lives in `common/redis` beside `RedisService`; the gateway and `RealtimeService` stay in
  `modules/realtime`, because they know users and rooms.
- `setupSocketAdapter(app)` in `shared/setup` sets it. `main.ts` and the integration helper call it after
  `setupApp`; the e2e helper does not, so those tests keep Nest's default adapter.
- The adapter's pub/sub clients wait for Redis as long as it takes (no command timeout, no retry limit). A
  rejected subscription would otherwise be an unhandled rejection: the adapter sends its (p)subscribe commands
  and drops the promises.
- The adapter swallows the rejections of those dropped promises (a client closed while Redis is down) and logs
  the client errors as warnings: such a rejection must not end the process.
- A token without `exp` counts as expired (`sockets-end-with-the-session`): the socket closes at once rather than
  live without a limit.

## Consequences

- `main.ts` imports nothing from `@modules/*`.
- `shared/setup` imports `common/redis`, as it already imports `common/errors` for `setupApp`.
- Rejected: setting the adapter inside `setupApp` (e2e would need Redis); a fake adapter for e2e (more code than
  leaving the default one).
