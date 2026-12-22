# Rate limit counters live in Redis, fail open, behind an optional proxy count

Date: 2026-12-15 · Status: accepted

## Context

The first limits kept their counters in the memory of one process. Behind a reverse proxy the API
saw the address of the proxy, so one limit covered every user; a restart or a second instance reset
the counters, which let the failed-login limit be dodged. Redis was already a dependency (health,
Socket.IO).

## Decision

- Every limit counter (`RateLimit` per address, `FailureLimiter` per email) is a Redis key with a
  TTL, through one `RedisCounter` of `common/redis`. The throttler storage is our own small class
  over it: no new dependency.
- The window is fixed, from the first hit; the old sliding window cannot be kept by a counter with a
  TTL. The numbers and the `429` with `Retry-After` stay.
- **Fail open.** When Redis cannot be reached, the limits are not applied: the request passes and
  the error is logged through Nest's `Logger`. A refused login or registration for every user would
  be a worse outage than a pause in the limits.
- `TRUST_PROXY` is the number of trusted reverse proxies, `0` by default; above zero `request.ip` is
  read from `X-Forwarded-For`. `.env.sample` warns that without a real proxy a client can forge its
  address with a header.
- Everything else of the first limits stays: limits only where a route asks, per address and per
  email, never per account lockout.

## Consequences

- The counters survive a restart and are shared by instances. A Redis outage lifts the limits until
  it is back.
- A request that meets a dead Redis waits for the command timeout of `RedisService` per counter
  command (three for a login) before it passes; a circuit breaker that skips Redis for a while would
  cut that and is not built.
- Rejected: fail closed with `503` (the limit would take the login down with Redis); the
  `@nest-lab/throttler-storage-redis` package (a dependency for a ten-line storage); a Lua script
  for the window (a `MULTI` does the same and the tests run on an in-memory fake without it); a
  per-account lockout (a denial of service against a known email); a global default limit with
  `@SkipThrottle` on the rest; limits switched off by `NODE_ENV` in the tests.
