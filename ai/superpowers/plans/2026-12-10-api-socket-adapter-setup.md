# Socket adapter in `common/redis` and `setupSocketAdapter`

**Goal:** MY-616: `RedisIoAdapter` is infrastructure (Redis pub/sub for Socket.IO) and knows no
feature, so it leaves `modules/realtime` for `common/redis`; `main.ts` stops importing from
`@modules/*`; the adapter is set by `setupSocketAdapter(app)` in `shared/setup`. Refactoring only:
behavior and the API contract do not change, so there is no spec. Fourth issue of the stage «12.
Порядок в API».

**Decisions:** `socket-io-with-redis-adapter` and `sockets-end-with-the-session` are not edited;
what they do not say goes into a new record.

## 1. Moves and the new setup

- `git mv modules/realtime/redis-io.adapter.ts common/redis/redis-io.adapter.ts`;
  `ADAPTER_CLIENT_OPTIONS` moves from `realtime.constants.ts` to `common/redis/redis.constants.ts`;
  `common/redis/index.ts` exports `RedisIoAdapter`; `modules/realtime/index.ts` stops exporting it.
- `shared/setup/socket-adapter.setup.ts`: `setupSocketAdapter(app)` calls
  `app.useWebSocketAdapter(new RedisIoAdapter(app))`. `main.ts` and `tests/support/integration.ts`
  call it after `setupApp`; `tests/support/test-app.ts` does not (no Redis).
- Layer check (`ai/rules/architecture.md`): `shared/` never imports `common/` except `shared/setup`,
  which wires the app. `socket-adapter.setup.ts` is in `shared/setup` and imports `@common/redis`;
  `common/redis` imports nothing from `shared/setup` or `modules`. The direction holds. `main.ts`
  then imports `@common/config`, `@shared/setup` and `AppModule`.
- Order: the adapter is set before `app.listen` (main) and before `app.listen` in the integration
  helper, as today. The adapter's `close` still disconnects both clients when the app closes.

## 2. Comments out, the "why" in docs

Code comments of `realtime.constants.ts`, `realtime.utils.ts` and `redis-io.adapter.ts` go. Their
reasons are not in the two records, so one new record
`2026-12-10-socket-adapter-lives-in-common-redis.md` holds them (pub/sub clients wait for Redis
without a timeout; the adapter's dropped promises must not crash the process; a token without `exp`
counts as expired); the map and the architecture row get the new places only.

## 3. The two `as` casts

- `readHandshakeToken`: `typeof auth !== 'object' || auth === null || !('token' in auth)` narrows
  `auth` to `object & Record<'token', unknown>`, so `auth.token` needs no cast. Weighed: a zod
  schema (`z.object({ token: z.unknown() })`, more machinery for one field); the narrowing is
  shorter and keeps the function pure.
- `createIOServer(...) as Server`: `IoAdapter.createIOServer` returns `any`. Weighed: (a) annotate
  the result, `const server: Server = super.createIOServer(...)`, no cast and no new type, but
  ESLint `no-unsafe-assignment` may flag it; (b) check `server instanceof Server` and throw
  otherwise, honest narrowing at the price of an unreachable branch; (c) a `createServer` helper
  with a generic return. Choice: (b): (a) fails `no-unsafe-assignment`, and `instanceof` narrows to
  `Server<any, ...>`, so `createIOServer` keeps an inferred return type (a declared `Server` fails
  `no-unsafe-return`). No `any`, no `@ts-expect-error`.

## 4. Tests (test first, seen failing, committed with the code)

- `tests/unit/socket-adapter.setup.spec.ts`: `setupSocketAdapter` registers a `RedisIoAdapter` on
  the app (a fake app records the argument; Redis is a lazy ioredis that is closed at the end).
- `tests/unit/realtime.utils.spec.ts`: `readHandshakeToken` cases (no object, `null`, no token, a
  token).
- `tests/unit/redis-io.adapter.spec.ts`: stays flat beside the other `common`/`shared` specs (the
  unit folders of `tests/unit` are per module group); only its import changes.

## 5. Docs

`ai/rules/architecture.md`: the `main.ts` row; `ai/map/api.md`: `common/redis`, `shared/setup`,
`main.ts`, `realtime` rows; the new decision record and its line in `ai/decisions/README.md`.

## Verify

The gate of `AGENTS.md`; the integration run on throwaway Postgres and Redis; the built API: no
warnings, health 200, `/openapi.json` byte-identical to `main`; a socket check by hand and with two
instances on one Redis.
