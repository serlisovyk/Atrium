# The web tests get their timeouts from the global config

Date: 2026-12-19 · Status: accepted

## Context

The first test of a web spec file pays the cold start: the import of the route and its chunks and
the first render. On a busy machine, which is the normal state here (several agents run the web
suite in parallel), that took more than the Vitest default of 5 s per test and more than 1 s on the
first wait. Measured on the whole web run under load (56 busy processes on 28 cores): 61 tests red,
57 of them with `Test timed out in 5000ms`, only 4 with `Unable to find` at a wait. A named timeout
on the cold wait of 12 specs (MY-799, on top of MY-798) cut the red tests of those files from 17 to
11, and three full runs beside two other agents still failed 23, 1 and 3 tests, all but two by the
test timeout.

## Decision

- `apps/web/vitest.config.ts`: `testTimeout` 15 s; `apps/web/vitest.setup.ts`: Testing Library
  `asyncUtilTimeout` 3 s. Both are named constants in their file.
- A web spec takes no timeout of its own, neither on a wait nor on a test.
- A passing test is not slowed: a wait ends the moment its element shows. Only a failing test waits
  longer before it fails.

## Consequences

- This reverses the per-spec named timeout of the plan of MY-798 (`FEED_LOAD_TIMEOUT`, and
  `LOADING_TIMEOUT` of the showcase spec); both are gone.
- A test that needs more than 3 s for one wait or 15 s as a whole is a slow test to speed up, not a
  limit to raise.
- Rejected: a timeout per spec (fixes the waits only, 4 of 61, and one constant per file); warming
  the routes in the setup (a second code path in the tests that the app does not have); changes to
  the Vitest isolation or pool (slower for every file to help the first test of each).
