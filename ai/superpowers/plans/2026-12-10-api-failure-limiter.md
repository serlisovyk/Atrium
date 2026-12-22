# FailureLimiter apart from the throttler

**Goal:** MY-617: `common/throttler/` holds only the request limit; the counter of failed attempts
(`FailureLimiter`, `TooManyFailuresException`) gets its own folder `common/failure-limiter/` and its
own module. Refactoring only: the behavior and the API contract do not change, so there is no spec.
Stage «12. Порядок в API».

**Decisions:** `auth-rate-limits` (the limits stay in memory, per process). Moving the counter to
Redis is MY-562 and stays out of scope.

## Findings

- `FailureLimiter` is used by `AuthService` (assert, record) and `PasswordResetService` (clear).
  `AccountModule` imports `ThrottlerModule` only for the `RateLimit` guard and never injects the
  counter: it keeps `ThrottlerModule` and does not import `FailureLimiterModule`.
- The counter state is a `Map` in the provider. One instance per process is guaranteed by Nest: a
  module class is instantiated once, so `AuthModule` and `PasswordResetModule` importing
  `FailureLimiterModule` share its single provider. The existing e2e test
  `POST /api/v1/password-reset/:token` «clears the failed login counter of the account» proves it
  (login failures counted by `AuthService`, cleared by `PasswordResetService`); no new test.
- `RATE_LIMIT_RETRY_AFTER_HEADER` is read by `RateLimitDocs` (throttler) and by `AuthController`
  (the failure-limiter case), and `RATE_LIMIT_ERROR_MESSAGE` by the throttler config and by
  `TooManyFailuresException`. Both folders need them, so they go to
  `shared/constants/api.constants.ts`, next to `UNAUTHORIZED_MESSAGE`: one declaration, and
  `failure-limiter` does not depend on `throttler`.
- `FailureLimiter` takes `RateLimitOptions`; it gets its own `FailureLimitOptions` (same shape) in
  `failure-limiter.types.ts`, and the failure-limit constants of the modules use it.

## Steps

1. This plan.
2. `refactor:` with `git mv` and no logic edits: `failure-limiter.service.ts`,
   `too-many-failures.exception.ts` to `common/failure-limiter/`, plus `failure-limiter.module.ts`,
   `failure-limiter.types.ts`, `index.ts`; `ThrottlerModule` no longer provides or exports
   `FailureLimiter`; the two constants to `@shared/constants`; `AuthModule` and
   `PasswordResetModule` import `FailureLimiterModule`; imports updated; `pnpm lint:fix`.
3. `docs:` `ai/map/api.md` (the `common/throttler/` row, a new `common/failure-limiter/` row).

No test moves: no spec targets the limiter itself (the specs go through HTTP in
`tests/e2e/identity`); the one import in `rate-limits.e2e.spec.ts` is updated.

## Verification

- The suite of `AGENTS.md`, the integration tests on throwaway containers, the built API started
  once, its `/openapi.json` byte-identical to the one built from `main`, the lock and the reset by
  hand with curl.
