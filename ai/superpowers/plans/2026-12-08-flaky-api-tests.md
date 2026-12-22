# Flaky API tests in parallel runs

**Goal:** MY-539: `pnpm --filter @atrium/api test` and `test:integration` pass when several runs
share one machine (several worktrees verifying at once), and a single run is not slower.

**Spec:** none. No observable behavior changes; only tests and their setup.

**Decisions:** `tests-commit-with-code` (a fix and its proof in one commit), `api-tests-outside-src`
(the helpers stay in `apps/api/tests/support`).

## The author's answer (2026-12-08, final)

Reproduce first, then pick the minimal fix for the cause found and describe it here; do not stop for
approval of the plan; no timeout is raised before the cause is known.

## Reproduction

Machine: 28 logical CPUs, other agents running their own test suites at the same time. Shared
package built, a throwaway PostgreSQL per integration run (`atrium-pg-my-539-a`, `-b`).

| Run (all started at once)             | Result before the fix                                         |
| ------------------------------------- | ------------------------------------------------------------- |
| one `test`, alone                     | 993 passed, 27-30 s                                           |
| three `test`                          | 1, 6 and 5 failed tests, 66 s each                            |
| one `test:integration`, alone         | 215 passed, 17 s                                              |
| two `test:integration` and two `test` | 86 and 81 failed integration tests, 7 and 7 failed unit tests |

What failed: nearly every failure is `Test timed out` (15 s in `unit`, 5 s in `integration`), in
tests that register, log in or change a password: `account/password`, `password-reset` (twice),
`audit/list`, `audit/reset-link-events`, `auth/rate-limits`, the `beforeAll` of `invite-link`, and
in the integration project `account`, `admin-reset-link`, `members` and most files that register
users. The list matches the one in the issue. Other failures were not plain timeouts:

- `password-reset`, `answers 204 ...`, got `404`: the previous test timed out, its code kept running
  and the next test's `afterEach` reset the fake database under it. A knock-on of the timeout.
- `audit.integration`, `keeps the events of an account that is deleted` (seen once after the first
  fix, under four runs): see cause 2.
- `account/password`, `lets the client in again once the window has passed`, got `401` instead of
  `429` (cause 3).
- Nine `test` runs in a row (three rounds of three) after the argon2 fix: one round had up to 106
  failures `connect EADDRINUSE 127.0.0.1:<port>` (cause 4); `netstat` showed 15 300 of the 16 384
  dynamic ports in `TIME_WAIT`.

## Cause

1. **CPU starvation by argon2.** The services call `hash(password)` with the library defaults
   (argon2id, 64 MiB, 3 passes, 4 lanes). One hash is about 40 ms alone, but a lane is a thread: a
   file with a few dozen registrations, logins or password checks, times many vitest workers, times
   several runs, is hundreds of 4-thread jobs on CPUs that other runs also use, so a test that takes
   1 s alone takes more than its timeout.
2. **A read of the global audit log in an integration test.** The test took the first
   `logged_out_everywhere` event of the whole log, and another file of the same run (`account`)
   writes such events too. `ai/rules/testing.md` already says an integration test reads only its own
   data; this one broke it.
3. **A one-second margin against the access token life.** The rate-limit window of the password
   route is 15 minutes, the same as the access token. The test logged in under the real clock and
   then froze `Date`, so the token had already used part of its second when `almost` (window minus
   one second) was sent; under load the margin is gone and the token is expired (`401`).
4. **Ports of the machine.** `supertest` opens a connection per request (`agent: false`) to a server
   it starts for that request. One `test` run makes about 1 750 connections (counted by patching
   `net.Socket.prototype.connect`); each stays in `TIME_WAIT` for minutes and the Windows dynamic
   range is 16 384 ports. Nine runs in two minutes, or a few worktrees, exhaust it and every new
   connection fails with `EADDRINUSE`. The ports are shared by every process of the machine, which
   is what links the runs.

## Choice

- **Fix 1: cheap argon2 parameters in every test.** A setup file (`setup-argon2.ts`) mocks `argon2`
  for both vitest projects: `hash` gets `memoryCost` 1024 KiB, `timeCost` 1, `parallelism` 1 unless
  a call passes its own; `verify` stays the real one (it reads the parameters from the stored hash).
  The two specs that spy on `verify` build their own `argon2` mock; they wrap the real module with
  the same helper (`withCheapArgon2`). Production code and its parameters do not change, and a
  test-only mock cannot reach a real service. Rejected: raising `testTimeout` (hides the load, the
  suite stays slow and fails again under more load); one timeout for both projects (a symptom, not
  the cause); an env variable for the argon2 cost in the services (production code would gain a way
  to weaken the hash).
- **Fix 2: the audit test finds its own event** by the id read from the database before the account
  is deleted.
- **Fix 3: the password window test freezes `Date` before it logs in**, so the token and the window
  start from the same instant.
- **Fix 4: one connection per app.** `createTestApp` and `createIntegrationApp` listen on a loopback
  port (`0`) once, and `setup-keep-alive.ts` gives the requests of `supertest` a keep-alive agent
  (it opts out of pooling with `agent: false`; a spec is not changed). A run then opens about 160
  connections instead of 1 750. Rejected: changing the Windows TCP settings (outside the repo, the
  author's machine); a retry on `EADDRINUSE` (hides it); `agent(...)` in every spec (54 files).
- The timeouts stay as they are.

## Verification

- The same four-run load, then three `test` runs at once, three times in a row: no failure.
- A single `test` and a single `test:integration`: durations before and after, in the report.
- The `AGENTS.md` checks. `register.e2e` still asserts that a stored hash is `$argon2id$`.

## Files

- `apps/api/tests/support/cheap-argon2.ts`, `setup-argon2.ts`, `setup-keep-alive.ts`, `test-app.ts`,
  `integration.ts`, `apps/api/vitest.config.mts`.
- `apps/api/tests/e2e/auth/login.e2e.spec.ts`, `rate-limits.e2e.spec.ts`,
  `account/password.e2e.spec.ts`, `apps/api/tests/integration/audit.integration.spec.ts`.
- `ai/rules/testing.md`: the argon2 line under "Mocking", the in-process line under "Kinds of
  tests".
