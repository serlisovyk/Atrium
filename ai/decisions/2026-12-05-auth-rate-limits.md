# Auth rate limits per address, in memory

Date: 2026-12-05 · Status: superseded by 2026-12-15-rate-limits-in-redis-fail-open.md

## Context

Login can be brute-forced and registration spammed. The design asks for limits per client address and
a `429` with its own code. There is no proxy and no Redis yet.

## Decision

- `@nestjs/throttler` with its in-memory storage, a sliding window per route and address: login 5 per
  15 minutes, registration 3 per hour, refresh 20 per minute.
- A route is limited only when it asks, with the `RateLimit` decorator of `common/throttler`. There is
  no global guard, so a new route is never limited by accident.
- The address is `request.ip`; `trust proxy` stays off until a reverse proxy is put in front of the
  API, and then it is turned on together with that proxy.
- The limits are per address only, not per account.

## Consequences

- A restart resets the counters and several instances would not share them; a Redis storage replaces
  the memory one when Redis arrives.
- Everyone behind one address (a university network) shares its limits; the numbers are strict on
  purpose, and a constant per route changes them.
- An attacker cannot lock a known account out from his own address, which a per-account lockout
  would allow.
- Rejected: a per-account lockout (a denial of service against a known email); a global default limit
  with `@SkipThrottle` on the rest; switching the limits off by `NODE_ENV` for the tests (code that
  never runs in production proves nothing about it).
