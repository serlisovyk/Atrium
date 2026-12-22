# Socket.IO gateway

**Goal:** MY-507: a Socket.IO gateway in `apps/api` with a Redis adapter, token-checked connections
and rooms for a user, a workspace and a project, plus `RealtimeService` to send to them. Behavior is
in `../specs/2026-12-08-socket-gateway.md`.

**Decisions:** `health-checks-database` (Redis joins `health()` now; a new record extends it),
`access-token-session-id`, `ban-fields-on-user`. New record: `socket-io-with-redis-adapter`.

## Author's answers

1. Redis client `ioredis`, for the adapter and for the health check.
2. Path `/api/socket.io`, default namespace; the Vite `/api` proxy gets `ws: true`.
3. `RealtimeService` with `toUser`, `toWorkspace`, `toProject`.
4. `/health` checks Redis in this issue.

## Decided in this plan

- The adapter is Nest's documented one: `RedisIoAdapter extends IoAdapter`, set in `main.ts` with
  `app.useWebSocketAdapter`. The unit and e2e tests have no Redis, so they run on Nest's default
  adapter; the integration helper sets the Redis one.
- Authentication is a Socket.IO middleware registered in `afterInit`, so a refused client never gets
  a connection; the error is `UNAUTHORIZED` and nothing else.
- Besides the token, the handshake reads the database (session alive, account not banned): a socket
  is a long-lived connection, unlike one request, and a closed session or a ban must stop a new one.
  An already open socket is not cut (out of scope, see the spec).
- Room names are `user:`, `workspace:` and `project:` plus the id, built in one place. A client
  joins by id, not by slug; a guest cannot join a workspace room.
- Access to a join is `RealtimeAccessService`: the membership of the user in the workspace, and for
  a project `toVisibleProjectsWhere` of `modules/projects`, the same filter the API uses.
- `common/redis`: `RedisModule`, `RedisService extends Redis` (lazy connect, short timeouts),
  `isUp()` that never throws, like `PrismaService.isDatabaseUp`.

## Changes

- Dependencies: `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io`,
  `@socket.io/redis-adapter`, `ioredis`; dev: `socket.io-client`.
- `packages/shared`: `realtime`: `joinWorkspaceRoomRequestSchema`, `joinProjectRoomRequestSchema`,
  `roomJoinResponseSchema`, the event names.
- `apps/api`: `common/redis`, `modules/realtime` (gateway, adapter, access, service, utils),
  `SystemService` pings Redis, `main.ts` sets the adapter, `AppModule` imports the module.
- `apps/web/vite.config.ts`: `ws: true` on the `/api` proxy.
- Docs: decision `socket-io-with-redis-adapter` and a new dated record that extends the health
  decision (the old one gets `superseded by`), `ai/rules/security.md`, `ai/map/api.md`, `ai/map.md`,
  README.

## Tests (first, seen red)

- Shared: the join schemas.
- Unit: room names; e2e of `/health`: `503` when Redis is down, the database message first when both
  are.
- Integration, real Redis: a token connects and gets its personal room; no token, garbage, expired,
  a closed session and a banned user are refused with `UNAUTHORIZED`; an owner joins their project;
  a stranger is refused a workspace and a project of another workspace; a guest joins only their
  project and no workspace room; a bad payload is refused; `RealtimeService` reaches a user, a
  workspace and a project room, and only those; a send from a second API instance on the same Redis
  reaches a client of the first; `/health` is `200` with Redis up.

## Verification

The six checks of `AGENTS.md`; the integration tests on throwaway Postgres and Redis containers; a
Node Socket.IO client against my own server (a fresh token, none, a garbage and an expired one; own
project room, another's workspace room); `/health` with Redis up and with Redis stopped.
