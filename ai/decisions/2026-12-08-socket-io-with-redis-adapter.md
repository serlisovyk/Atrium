# Socket.IO with a Redis adapter

Date: 2026-12-08 · Status: partly superseded by 2026-12-20-room-join-has-no-reply.md

## Context

A change on the board must reach the other tabs without a reload, and the API may run as several
instances, so a send from one must reach a client connected to another. Nest has first-class support
for Socket.IO gateways; plain WebSocket has no rooms, no reconnection and no fallback.

## Decision

- Socket.IO gateway in `apps/api` (`modules/realtime`), path `/api/socket.io` (the dev proxy of
  `/api` carries it with `ws: true`), default namespace. Nest's documented `RedisIoAdapter` on
  `@socket.io/redis-adapter`, set in `main.ts`.
- The Redis client is `ioredis`, for the adapter and for the health check (BullMQ will use it too).
- The access token goes in the handshake (`auth.token`) and is checked like the HTTP guard checks
  it, plus the database: the session is open and the account is not banned. A refusal is always
  `UNAUTHORIZED`. A socket is long-lived, so this read is worth one query, unlike the guard's per
  request.
- Rooms: `user:<id>` (joined on connect), `workspace:<id>` and `project:<id>`. A client joins by
  event (no reply: `2026-12-20-room-join-has-no-reply.md`), and the access is the API's: a member
  for a workspace (a guest never joins: its events would show projects the guest cannot see),
  `toVisibleProjectsWhere` for a project.
- Services send through `RealtimeService` (`toUser`, `toWorkspace`, `toProject`) after the change is
  saved.

## Consequences

- Real-time needs Redis in every environment; the API does not start without `REDIS_URL`.
- A live socket keeps its rooms until it disconnects: a ban or a closed session stops only the next
  connection or join. Cutting live sockets is a later change if it is needed.
- Unit and e2e tests run on Nest's default adapter without Redis; the integration tests set the
  Redis one.
- Rejected: the Redis client `redis` (BullMQ needs `ioredis`, one client for both); joining rooms by
  slug or on connect (a join must be an access check, and a guest has no workspace room); events
  through the REST responses only (no push).
