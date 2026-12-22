# Auth Rate Limits Implementation Plan

**Goal:** MY-408: stop brute-forcing login and spamming registration with per-address limits and a
`429` in the error envelope.

**Spec:** `ai/superpowers/specs/2026-12-05-auth-rate-limit.md`. Decisions: `auth-rate-limits`
(written with this plan), `errors-translated-by-code`, `api-layout-after-swoosh`,
`api-tests-outside-src`.

## Author's decisions (final)

- Strict limits per address: login 5 per 15 minutes, registration 3 per hour, refresh 20 per minute.

## Findings

- `@nestjs/throttler` 6 counts per route handler (its key hashes the class, the handler, the
  throttler name and the address), keeps `ttl` in milliseconds and sets `Retry-After` in whole
  seconds on the response before it throws; the filter replies on that same response, so the header
  survives.
- Its exception message is `ThrottlerException: Too Many Requests`; the module option `errorMessage`
  replaces it with a fixed English message for the envelope.
- A global `APP_GUARD` would limit everything and need a `@SkipThrottle` on the rest. The guard is
  used per route instead: a `RateLimit` decorator of `common/throttler` is
  `UseGuards(ThrottlerGuard)` plus `Throttle`, so a route is limited only when it asks, and
  `modules/auth` never names the guard.
- With `blockDuration: 0` the storage keeps a sliding window of hits and does not start a block of
  its own, so `Retry-After` is the time until the oldest hit leaves the window.
- The module needs one default throttler; it is a generic cap (`DEFAULT_RATE_LIMIT`) for a route
  that uses the decorator without options, never reached by the three routes, which pass their own.
- The default tracker (`request.ip`) is kept; `trust proxy` stays off (spec, "The client address").
- Production code has no switch for tests. The e2e tests inject a throttler storage they own
  (`overrideProvider(ThrottlerStorage)`) and empty it before each test; the existing tests register
  and log in far more often than the limits allow, so without that reset they would answer `429`.
- The window is not slept through: the storage reads `Date.now()`, so the test fakes only `Date`
  (`vi.useFakeTimers({ toFake: ['Date'] })`) and moves it past the window. The tests of the limits
  use the real numbers.

## Tasks

Commits on `my-408-auth-rate-limit`; each `feat:` test first and committed with its code.

1. **Docs.** This plan, the spec and the decision `auth-rate-limits`, with their index lines
   (`docs:`).
2. **`@nestjs/throttler`** (`build:`).
3. **The code.** `TOO_MANY_REQUESTS` in `ERROR_CODE` of `@atrium/shared` and in
   `STATUS_TO_ERROR_CODE` (`feat:`). Test: `toErrorCode(429)`.
4. **The limits.** `ThrottlerModule` and the `RateLimit` decorator in `common/throttler`; the three
   limits as constants in `modules/auth`; the decorator on the three routes; a `429` in their
   Swagger (`feat:`). Tests (e2e): over the limit on each route, the envelope and `Retry-After`, the
   window passing, separate counters per route, a refused refresh keeps the cookie, logout, `me` and
   health unlimited, the OpenAPI document.
5. **Docs.** `README.md`, `ai/map.md` (trimmed to stay at its limit), `ai/rules/api.md`,
   `ai/rules/security.md` (`docs:`).

## Verification

The checks of `AGENTS.md`, the integration tests on a throwaway PostgreSQL, and a curl run: 6 logins
(the 6th is `429` with `Retry-After`), 4 registrations, 21 refreshes, 30 health checks, `me` and
logout unlimited, and a restart that resets the counters.
