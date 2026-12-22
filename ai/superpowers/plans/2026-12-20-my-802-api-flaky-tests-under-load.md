# API tests: two flakes under load

**Goal:** MY-802. Two API tests fail on a loaded machine and pass on a rerun; each costs a ~4 min
rerun and a suspicion of someone else's branch. No spec: the product does not change.

## Evidence (before any change)

Load: two `vitest run --project unit` loops and one `test:integration` loop (own database and Redis)
on 28 cores, while the two target specs ran ten times each, one after another. Every run takes 55 to
80 s instead of 7 s.

| Test                                                                       | Without load | Under load, 10 runs                                          |
| -------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------ |
| `project-members` «returns at most the default page of people» (spec :176) | 0.29-0.31 s  | 4 runs red, `Test timed out in 5000ms`; green ones 1.3-2.1 s |
| `me.e2e` «takes the Bearer scheme in any letter case» (spec :147)          | 22/22 green  | 0 red, no `ECONNRESET`                                       |

## Causes

1. **`project-members`**: the test registers 20 users over HTTP (`addMember` =
   `POST /auth/register`, a rate-limit reset, a hash, a session, then a `membership` insert) and
   renames each with one more `update`: about 60 round trips in a loop, 0.3 s alone and 5 s when the
   CPU is shared. The test checks the size of a page, not registration. Fix: one `createMany` of the
   users and one of their memberships; and the scene of the spec (`createScene`, built 24 times)
   gives its people their names at registration instead of one `update` each.
2. **`me.e2e` `ECONNRESET`**: **not reproduced.** What was tried, all green: ten full runs of the
   spec under the load above; a stall of the event loop of 5.5 s between two requests (longer than
   the 5 s keep-alive timeout of the Node server); a sweep of idle gaps around the keep-alive
   timeout (2 s timeout, 70 gaps of 0.8 to 2.2 s); the shape of the failing spot, 15 times in two
   processes under load: a request, then three `createTestApp` + `app.close()` (as the three
   `adminEmails` tests before it), then the request again (gaps of 0.8 to 4.5 s). The Node client
   already drops a kept-alive socket a second before the server would, which is why an idle timeout
   is not the cause here. With no reproduction a change to the shared agent would be a guess, so
   none is made: the task asks for the cause, not a retry or a longer timeout.
3. **Cold start on the 5 s and 10 s defaults.** The first run after the fix under the same load
   still had 3 red of 10: the first test of the file (the scene) and one more on
   `Test timed out in 5000ms`, and the app-start hook of `me.e2e` on `Hook timed out in 10000ms`.
   The `unit` project already has 15 s (MY-799); the `integration` project had the default 5 s and
   no project had a hook timeout above 10 s. The same global config, as for the web in the decision
   `web-test-timeouts-are-global`: no spec sets its own.

## Steps

1. `fix:` `project-members` builds its 20 people with `createMany` (users and memberships);
   `registerUser` and `addMember` take an optional name. The test is the same one, seen red under
   load above and green below.
2. `fix:` `apps/api/vitest.config.mts`: `testTimeout` 15 s for `integration` too, `hookTimeout` 30
   s, named constants.
3. `docs:` only if a general rule comes out: a line in `ai/rules/testing/` that data for a page or a
   limit is created in bulk, not by the request of every row.

## Verification

- The same load, ten runs of both specs: `project-members` green; `me.e2e` still green.
- `pnpm --filter @atrium/api test:integration` on the own containers, `pnpm verify`.

## As built

Same load every time (two unit loops and an integration loop beside; a run of one spec takes 40 to
130 s instead of 7 s), ten runs of each of the two specs one after another:

| State                                  | `project-members` red | the crowd test                  | `me.e2e` red (`ECONNRESET`)   |
| -------------------------------------- | --------------------- | ------------------------------- | ----------------------------- |
| before                                 | 4 of 10               | 1.3 to 5.1 s, 3 timeouts of 5 s | 0 of 10 (0)                   |
| crowd in bulk, scene names at creation | 2 of 10               | not red                         | 1 of 10 (app-start hook 10 s) |
| plus 15 s tests and 30 s hooks (final) | 0 of 10               | 0.29 to 1.28 s                  | 0 of 10 (0)                   |

Without load the crowd test goes from 0.29-0.31 s to 0.10-0.18 s. `ECONNRESET` never showed in 40
runs of the spec and the three probes above; the failure on `main` stays unexplained, and what is
known about it is written here so the next occurrence is read against it: it was one
`read ECONNRESET` in a run beside other agents, the spec passes 3 x 22 on a rerun, and neither an
idle keep-alive timeout nor port reuse across the apps of the spec reproduces it.
