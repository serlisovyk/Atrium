# Integration specs in parallel: a database and a Redis per worker

**Goal:** MY-797. The full integration suite (75 files, 696 tests) takes about 6.5 minutes because
the files run one at a time (`fileParallelism: false`): each file spends about 2.7 s raising
`AppModule` and the machine works in one thread. Each vitest worker gets its own Postgres database
and its own Redis database; the files run in parallel. No spec: no behavior of the product changes.
`test:integration:affected` (MY-796) is untouched: it runs vitest through the same project.

## Author's answers (2026-12-19, final)

- **Database:** the `globalSetup` of the `integration` project migrates the database of
  `DATABASE_URL` (the template) once, then creates one database per worker,
  `CREATE DATABASE <name>_w<n> TEMPLATE <name>` (dropped and recreated if a previous run left it);
  its teardown drops them. A worker picks its database by `VITEST_POOL_ID` in
  `setup-integration-env.ts`. One `DATABASE_URL` stays the only input for people, agents and CI.
- **Redis:** the Redis database number is the worker number (`/1` to `/N`, at most 15). BullMQ
  queues, the Socket.IO adapter and `resetRateLimits` work in their own database without prefixes.
  Pub/sub channels do not depend on the database number: if the adapter's channels collide across
  workers, add a per-worker channel key and prove it with a test.
- **Workers:** `maxWorkers` 4 by default; measure 2, 4 and 6 and report.
- `test:integration:affected` keeps working on top of the same run. No new dependency.

## Decisions of the plan

1. **Naming as a pure function** (`tests/support/worker-resources.ts`):
   `toWorkerResources(databaseUrl, redisUrl, workerId)` returns the worker's database URL
   (`<name>_w<id>`) and Redis URL (`/<id>`; a path already in the `REDIS_URL` is replaced). It
   rejects a worker id above 15 (Redis has databases 0 to 15). Test first, in `tests/unit/`, so
   `pnpm test` covers it without a database.
2. **`globalSetup`** (`tests/support/global-setup-integration.ts`): takes the template URL from
   `DATABASE_URL` (the test value when unset, like the setup file), runs `prisma migrate deploy`
   against it, connects to the `postgres` maintenance database (the template cannot be copied while
   anyone is connected to it), and drops (`WITH (FORCE)`) and creates `<name>_w1` to
   `<name>_w<maxWorkers>`. The queries go through the `pg` client Prisma's adapter already brings:
   no new dependency in `package.json`. It provides the template URL to the workers with
   `provide`/`inject`, so a setup file that runs again in a reused process never stacks a second
   suffix. The returned teardown drops the worker databases.
3. **The worker** (`setup-integration-env.ts`): sets `DATABASE_URL` and `REDIS_URL` from
   `toWorkerResources` and `VITEST_POOL_ID`, overriding the shell values (the other variables still
   get a test value only when unset). `query-count.ts` and the specs that read
   `process.env.REDIS_URL` / `DATABASE_URL` follow without a change.
4. **Workers:** `maxWorkers: 4` and `fileParallelism: true` on the `integration` project only: the
   unit project keeps vitest's default. If vitest takes `maxWorkers` only at the root, the
   integration script passes it on the command line instead; the measurement picks 4 unless 2 or 6
   is clearly better.
5. **Socket.IO adapter channels:** pub/sub is shared by every Redis database, so the adapters of two
   workers form one cluster (and the existing note on `fetchSockets` stalls across files would now
   hold across workers). The adapter's `key` takes the database number of its client
   (`socket.io-<db>`): a worker's apps meet only each other. Test first: a unit spec of the adapter
   key, and an integration spec with two apps on different Redis databases whose rooms do not see
   each other.
6. **Tests that break in parallel** are fixed in the test (shared rows, global counters, fixed
   ports, a bare `count()`): none goes back to a sequential run. Each one found is listed in the
   report.
7. **CI:** the service database stays the one template: the step `prisma migrate deploy` goes away
   because the `globalSetup` migrates it; the job needs nothing else (the `postgres` database exists
   in the image).
8. **Docs** (`docs:` commit): `ai/rules/testing/structure-and-mocking.md` (the "one at a time" rule
   becomes "one database and one Redis database per worker; a test touches only its own rows and
   keys"), `ai/rules/testing/tdd-and-kinds.md`, `ai/rules/testing/manual-api-check.md` if the
   database preparation changes, `apps/api/README.md`, `ai/map/api/folders/base.md`,
   `ai/skills/prisma-migration.md` if it names the migrate step of the suite. A decision record
   `parallel-integration-per-worker-resources` for the durable choice (a database from a template
   and a Redis database per worker, rejected: key prefixes, sequential files).

## Steps

1. This plan alone (`docs:`).
2. `worker-resources.spec.ts` seen failing, then `toWorkerResources` (`feat:`, with the adapter key
   and its specs in a second `feat:` commit).
3. `globalSetup`, the worker setup, the config and the CI step: the parallel run itself (`feat:`),
   with the fixes of the tests that break (`fix:` each, or in the same commit when the cause is the
   parallel run itself).
4. Docs commit.

## Verification

Own containers `atrium-pg-797` (host port 15760) and `atrium-redis-797` (16760), removed at the end
(`ai/rules/testing/manual-api-check.md`). **Before:** the full suite sequential once, timed.
**After:** parallel, three runs in a row green; 2, 4 and 6 workers timed;
`test:integration:affected` for a labels-only change. The rate limit spec stays green while other
files run. Then the chain of `AGENTS.md`, once, last.
