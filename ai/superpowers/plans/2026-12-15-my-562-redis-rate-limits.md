# Rate limits in Redis and behind a proxy

**Goal:** MY-562. The request limits (`common/throttler`) and the per-email failure limit
(`FailureLimiter`) keep their counters in Redis instead of the memory of one process, and the client
address is read through `X-Forwarded-For` when the API runs behind a proxy. Behavior is in the spec
`2026-12-15-my-562-redis-rate-limits.md`. `apps/api` only.

**Decisions:** `auth-rate-limits` (what is replaced), `health-checks-database-and-redis` and
`pino-logger` (the Redis client and the log that the fail-open error goes to).

## Author's answers (issue, 2026-12-15)

- The `ThrottlerModule` storage is our own small one on the existing `RedisService`, no new
  dependency.
- Redis unavailable: fail-open. The request passes, the error goes to the log through Nest's
  `Logger` (`nestjs-pino`). A dated decision record, which replaces `auth-rate-limits`.
- `TRUST_PROXY` is the number of trusted proxies, off (`0`) by default, in `common/config` and
  `.env.sample` with a warning that without a real proxy the address can be forged by a header.
- `FailureLimiter` moves to Redis counters with a TTL; `assertBelowLimit`, `recordFailure` and
  `clear` stay, except that they are `async`.

## Choices made in this plan

- **One counter for both users:** `RedisCounter` in `common/redis` (provided and exported by
  `RedisModule`, which is global). `hit(key, ttl)` adds one to a counter whose window starts at the
  first hit; `peek(key)` reads it; `delete(key)` removes it. All three catch a Redis error, log it
  with `Logger.error` and answer as if the counter were empty: the fail-open rule lives once, not in
  each user. A hit is `MULTI` of `SET key 0 PX ttl NX`, `INCR`, `PTTL`: the key always has a TTL,
  even if the process dies halfway, so a counter can never outlive its window. Keys start with
  `counter:`.
- **A fixed window instead of a sliding one.** A counter with a TTL cannot slide; the window runs
  from the first hit (the first failure for the email limit). The numbers stay (login 5 per 15
  minutes per address, 10 failures per hour per email, registration 3 per hour, refresh 20 per
  minute). The old record said "sliding window"; the new one says why.
- **`RedisThrottlerStorage`** (`common/throttler`) implements `ThrottlerStorage` over
  `RedisCounter`: `totalHits` is the counter, `isBlocked` is `totalHits > limit`,
  `timeToBlockExpire` is the seconds left of the window (the routes use no extra block time,
  `blockDuration` is ignored). `ThrottlerModule` builds it with `forRootAsync` and hands it to the
  library as `storage`.
- **`FailureLimiter`** keeps its three methods, now `async`, over `RedisCounter` under
  `failures:<key>`. `reset()` and the `Map` and `sweep` are deleted; a test empties Redis itself
  (below). Callers (`AuthService.login`, `PasswordResetService`) get an `await`.
- **`TRUST_PROXY`:** `z.coerce.number().int().min(0).default(0)` in the env schema,
  `app.trustedProxies` in the transform. `setupTrustProxy(app, count)` in `shared/setup` calls
  Express `trust proxy` with the number when it is above zero and does nothing otherwise, so
  `request.ip` (the tracker of the guard) is the address the nearest trusted proxy saw. Called from
  `setupApp`.
- **Tests without Redis:** `pnpm test` stays free of Docker. The e2e `createTestApp` replaces
  `RedisService` with an in-memory `FakeRedis` (`tests/support/fake-redis.ts`: `set` with `PX NX`,
  `incr`, `get`, `pttl`, `del`, `scan`, `multi`, `isUp`; it reads `Date.now()`, so the tests keep
  crossing a window by faking only `Date`). It can be told to fail, for the fail-open test.
  `throttlerStorage.onApplicationShutdown()` (74 calls) becomes `resetRateLimits()` from the same
  support files: it deletes the address counters (`counter:throttler:*`) in the fake in e2e and in
  the real Redis of the integration suite, as the storage reset did. The failure counters have
  `resetFailureLimits()` (e2e), because a test that changes its address between attempts must not
  clear the email counter. `createIntegrationApp` takes a config override (`app.trustedProxies`)
  like `createTestApp`: the env is read when `ConfigModule` is imported, so a stubbed `TRUST_PROXY`
  would not reach it.
- **Integration tests on the real Redis** (`fileParallelism` is off, so a reset cannot race another
  file): the `RedisCounter` (counts, the TTL is set, a second instance sees the same counter,
  `delete`), `FailureLimiter` (refuses after the limit, survives re-creating the service, `clear`
  lifts it), the login limit through the app (5 wrong logins then 429, still 429 after the app is
  closed and built again, `X-Forwarded-For` counted only with `TRUST_PROXY=1`), and an unreachable
  Redis (the counter answers as empty and logs).
- **Author's answer (2026-12-15, after the first report):** a successful login clears the failure
  counter of the email (`AuthService.login` calls `FailureLimiter.clear` once the credentials pass).
  Tests: an e2e (failures, a success, the full allowance again) and an integration case on the real
  Redis.

## Tasks (commits)

1. `docs:` this plan and the spec.
2. `feat:` `RedisCounter` with the integration test.
3. `feat:` `TRUST_PROXY`: env schema, `setupTrustProxy`, `.env.sample`, tests.
4. `feat:` `RedisThrottlerStorage` in `ThrottlerModule`; `FakeRedis`, `resetRateLimits`, the 74 call
   sites, the integration test of the login limit through the app.
5. `feat:` `FailureLimiter` on `RedisCounter`, async callers, the tests.
6. `docs:` the decision record (`auth-rate-limits` superseded), `README.md`, the maps, the indexes.

Every code commit builds and passes the unit and e2e tests.

## Verification

The six checks of `AGENTS.md`, the API integration suite on a throwaway Postgres and Redis, and by
hand against a server on its own port: five wrong logins then `429`; restart, the sixth still `429`;
`TRUST_PROXY=1` counts different `X-Forwarded-For` separately, without it the header is ignored;
Redis stopped, requests pass and the log has an error.
