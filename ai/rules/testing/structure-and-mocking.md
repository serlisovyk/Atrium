# Testing: structure, coverage and mocking

## Structure

- A test imports what it uses from `'vitest'` (`describe`, `test`, `expect`, `vi`, ...): there are
  no globals.
- A `describe` label names the unit (`validateEnv`, `HealthStatus`); a `test` label says the
  behavior (`names every invalid variable`). In `apps/api/tests` the label is by kind: an e2e spec
  names the route (`POST /api/v1/workspaces`), an integration spec the route or the scenario plus
  `on PostgreSQL`, a unit spec the class or the function. A spec never waits on a pause
  (`setTimeout`, `sleep`: ESLint): it waits on state with `vi.waitFor`. A service stub for a
  constructor is `createStub(Class, { method })`, never a cast.
- A package's Vitest setup file is `vitest.setup.ts` in the package root, next to
  `vitest.config.ts`; test helpers stay in `testing/`.
- A spec of the API imports its helpers from `apps/api/tests/support/` as `@tests/support/<name>`,
  never through `../../../`.
- Shared test helpers of the web app live in `src/shared/testing/`: rendering with the providers, a
  `fetch` stub (`stubFetchHandler` answers by request; `errorResponse`, `fillField`), the `Request`
  origin stub that `vitest.setup.ts` installs, and `fakeSocket`, which replaces `socket.io-client`
  there (`serverConnects`, `serverEmits`); it also stubs `fetch` with an anonymous `401` before each
  test, so the session restore of `Providers` never reaches the network. A helper that needs the
  app's router (`renderRoute`) lives in `src/app/testing/`, because `shared` must not import from
  `app`.
- The stubs and fixtures of one feature live in `features/<name>/testing/`, exported through its
  `testing/index.ts` (only what is imported from outside the folder) and imported as
  `@features/<name>/testing`. A `testing/` folder is test-only: a spec of any layer may import any
  feature's `testing/`, production code never does, and a feature's production `index.ts` never
  re-exports it. `shared/testing/` holds generic helpers only.
- An API spec takes a path from `API_ROUTES` and sends a request through `api`
  (`api.as(userIdOrSession)`, `api.anonymous`, `api.withRefreshCookie`, both from `createTestApp` /
  `createIntegrationApp`): it has no `*_PATH` of its own and no wrapper over supertest, and ESLint
  rejects a string that starts with `/api/v1`. A new route is one line in
  `tests/support/http/api-routes.ts`: a segment that names one thing is a string, a collection that
  takes an id is a function with an optional id (`members()`, `members(userId)`). The client signs a
  user id into a token; `withToken` and `withAuthorization` are for tokens and headers a test made
  up.
- Query the page as a user does: `getByRole` with a name, then `getByLabelText`, then `getByText`; a
  test id is the last resort. Use `findBy*` or `waitFor` for what appears later, never a fixed
  timeout. The cold start of a web spec (the import of the route, the first render) is covered by
  the global config of `apps/web` (`testTimeout` 15 s, `asyncUtilTimeout` 3 s): a spec takes no
  timeout of its own, neither on a wait nor on a test. The spec of a part behind `lazy()` imports
  that part at the top (`import './task-attachments'`), so its load is not counted in the wait.

## Coverage

- `pnpm test:coverage` runs the suite of every package with v8 coverage of `src` (no specs, test
  helpers, entry files or generated code); the API covers its `unit` project. A missed line or
  branch is read in `coverage/index.html`.
- Every package has a threshold for statements, branches, functions and lines in the
  `coverage.thresholds` of its `vitest.config`, one point below the coverage when it was set.
  `pnpm verify:full` and CI run `pnpm test:coverage` and fail under it; `pnpm verify` does not
  measure coverage. The API integration tests are not counted.
- A threshold rises when the coverage of its package has grown, in the change that grew it; it never
  drops without a reason written in the plan of the task. A gap is still a question of behavior, not
  of a number: the memo cache branches React Compiler adds to components are not behavior and stay
  uncovered, the threshold sits under them.

## Mocking

- Mock what is outside the unit: `fetch` in a web service test, the database service in an API e2e
  test, timers and the clock (`vi.useFakeTimers`) for anything that depends on time. A unit test
  never calls a real network or a real database.
- An API test that calls a rate-limited route runs on the in-memory `FakeRedis` that `createTestApp`
  puts in place of `RedisService` and empties it before each test (`resetFakeRateLimits`,
  `resetFakeFailureLimits`); the window is crossed by faking only `Date`, never by waiting.
- The fake Prisma (`tests/support/fake-prisma/`) is an engine plus declarations: a new model is a
  table in `store.ts`, a config in `schema/` (unique keys, defaults, generated fields), a delegate
  line in `index.ts` and one row per relation in `cascade.ts` (its `onDelete`); a relation a query
  reads in a `select`, a `where` or an `orderBy` is declared in `relations.ts`, and the fake throws
  and names it when it is missing. Its rows are typed by the generated Prisma models, never by a
  type of its own. `cascade.spec.ts` compares `cascade.ts` with the `.prisma` files, and a model
  that the fake does not hold is listed in that spec. A delete runs `Cascade` and `SetNull` and
  answers `P2003` on `Restrict` and `NoAction`: a test that leaned on another cascade is fixed by
  the schema.
- API tests hash with the cheapest argon2 parameters (`setup-argon2.ts` wraps `hash` in both
  projects; a spec that mocks `argon2` itself wraps the real module with `withCheapArgon2`): the
  production defaults starve the CPU when several test runs share a machine. The services keep the
  library defaults; a timeout is never the fix for a slow test.
- API tests take their timeouts from `apps/api/vitest.config.mts` (tests 15 s in both projects,
  hooks 30 s): the first test of a file pays its app's cold start on a loaded machine. A spec sets
  none of its own. Data that a test only needs to exist (the crowd of a page or a limit) is inserted
  with `createMany`, never made by the request of every row: 20 registrations took 5 s under load,
  one insert does not.
- An API app builder replaces the BullMQ queue and its processor with a fake (`withoutQueues`): no
  worker starts and no Redis key is written. A spec that needs the real queue passes its own random
  `queue.prefix` and deletes its keys.
- A test never depends on `.env`: it passes the values it needs.
- An integration test runs against the database it was pointed at through `DATABASE_URL`, never the
  author's dev data by accident; data for a test is created by the test, not by a shared dump.
- An integration test reads and counts only its own data (`where` its user, workspace or id; never a
  bare `count()` or a `total` over a shared table), and each integration spec has its own
  `EMAIL_DOMAIN`: a cleanup by domain deletes the accounts of every file that shares it.
- Integration files run in parallel, four workers, each with its own database copied from the
  template of `DATABASE_URL` (`<name>_w<n>`) and its own Redis database (`/<n>`); decision
  `parallel-integration-per-worker-resources`. Inside a worker the files run one at a time on that
  worker's database and Redis; a test still touches only its own rows and keys (no bare `count()`,
  no `flushdb`, no key pattern of another test) and never a fixed port or a counter shared between
  files. A spec that makes an app on another Redis database passes its own URL; the adapter channel
  carries the database number, so apps of two databases never meet.
- An e2e app gets `fakeStorage` instead of `StorageService`, so `pnpm test` needs no storage.
- The integration workers share one bucket of the storage: a test builds its keys with the key
  builders and touches only its own.
- Keep a mock small and explicit.
- A test is changed only when the behavior it describes changed on purpose; none is deleted or
  skipped to make a change pass.
