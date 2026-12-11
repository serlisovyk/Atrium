# Testing Rules

The project keeps an automated suite on Vitest. `pnpm test` runs it once in every package that has
tests; a package's own `test:watch` script watches. Work is test-driven. Why: decision
`tests-commit-with-code`.

## TDD

- **Red, green, refactor.** A failing test first, then the smallest code that passes it, then the
  refactor with the test green. A test that was never seen failing proves nothing.
- The test is committed together with the code that passes it, in one `feat:` or `fix:` commit: no
  separate `test:` commit. Test-first is checked in review by running the test against the parent
  commit, where it fails.
- A red test may import a module that does not exist yet. The `no-unsafe-*` lint rules are off in
  `*.spec.ts` and `*.spec.tsx`, the only files where they are.
- A test for code that already exists (a gap the coverage report shows) cannot fail first: it is its
  own `test:` commit, proven by breaking the branch it covers and seeing it fail.
- A bug starts with a test that reproduces it; the fix is done when that test passes.
- A change of behavior updates the test that described it first, then the code.

## Kinds of tests

| Kind        | File                          | Runs in                     | Covers                            |
| ----------- | ----------------------------- | --------------------------- | --------------------------------- |
| Unit        | `<file>.spec.ts`, next to it  | `pnpm test`                 | pure logic, schemas, utilities    |
| Component   | `<file>.spec.tsx`, next to it | `pnpm test` (jsdom)         | what the user sees and can do     |
| API unit    | `apps/api/tests/unit/`        | `pnpm test`                 | pure functions with many cases    |
| API e2e     | `apps/api/tests/e2e/`         | `pnpm test`                 | the assembled app, in-process     |
| Integration | `apps/api/tests/integration/` | `test:integration` of api   | the API against a real PostgreSQL |
| Browser     | `apps/web/e2e/*.e2e.spec.ts`  | `test:e2e`, not `pnpm test` | the few flows listed below        |

- `pnpm test` needs no database and no Docker: integration tests are excluded from it.
- **API tests live in `apps/api/tests/`, never in `src`**, by kind, mirroring `src/modules`:
  `e2e/<group>/<feature>/`, `integration/<group>/<feature>/`, `unit/<group>/`: a folder when the feature has
  several specs, a file named after it when one (`unit/identity/auth.utils.spec.ts`); the specs of `system`,
  `audit`, `realtime` and `common` stay outside the groups. A service, a guard, a filter or
  a controller is tested through HTTP in e2e, not as a unit; a unit test is for a pure function
  (`validateEnv`, `toErrorCode`) or for a method no route calls (`WorkspaceAccessService`, an owner's method
  that other modules call),
  built over the shared fake. The other packages keep their tests next to the code.
- An API e2e test builds the app from `AppModule` with the same prefix, filter and pipes as the real
  entry, replaces what is outside the process (the database service) with the shared fake and calls it
  over HTTP in-process. The helpers listen on one loopback port (`0`) per app and `setup-keep-alive.ts`
  makes `supertest` reuse its connection: a connection per request exhausts the ports of the machine
  (Windows keeps each closed one for minutes) when several runs share it.
- **API test helpers live in `apps/api/tests/support/`**, never in a spec: `createTestApp` builds the app
  over the one in-memory fake Prisma (`fake-prisma/`: its rows are `db`, `resetFakePrisma` empties them),
  `setupFiles` stub the env, `requests`, `seed` and `integration` hold the request, seeding and
  registration helpers. A spec builds none of these itself, and takes `generateToken` / `hashToken`
  from `@shared/utils`. A constant or helper only one spec uses stays in that spec.
- A spec longer than about 400 lines splits by endpoint into a folder of the feature
  (`e2e/auth/login.e2e.spec.ts`); a file in `apps/api/tests` stays within that size.
- Playwright covers only the flows unit tests cannot: login, joining by an invite link in a second
  browser, moving a card on the board, auto-scheduling, collaborative editing in two tabs. Another
  scenario needs the author's explicit yes; anything a unit or component test can prove stays out of
  the browser suite.
- A browser scenario prepares its data through the API, never the UI, and parses each answer with its
  shared schema. The browser's traffic reaches the API through the Vite proxy (pinned to the IPv4
  loopback in the config) and shares its per-address rate limits (registration: 3 an hour), so a
  scenario that registers users seeds them straight at the IPv6 loopback (`seedBoard`).
  This split is temporary: it goes when the limits become proxy-aware (`X-Forwarded-For`) or when
  Playwright runs in CI.
- Waits are on state, never a pause: the presence of the other tab says its socket has joined the
  room. The first visit to the cold Vite server may reload the page once it has optimized a
  dependency of a lazy route and abort a navigation in flight, so a scenario retries its navigation
  (`toPass`) and has a longer timeout.

## What to test

- **Shared schemas**: what a schema accepts and what it rejects.
- **Pure logic**: the scheduling algorithm, the link parser, fractional indexes, utilities, with the
  empty and the edge cases.
- **API services and endpoints**: status, body shape and every error case: a schema failure, a
  missing record, no or bad token, a conflict; the error envelope for an unknown route, a malformed
  body and an unexpected error.
- **Isolation**: every module with user or workspace data has a test where a second user gets `404`
  on the first user's records (`ai/rules/security.md`).
- **Config**: a missing or malformed env variable stops the start and is named in the message.
- **Web services**: the request, a non-2xx answer, a payload that fails its schema.
- **Components**: every state that renders differently: pending, error, empty, filled, disabled.
- **Hooks**: the logic moved out of a component, through `renderHook` or the component that uses it.

## What not to test by default

- Plain constants and configuration without behavior.
- Styling classes, the browser's own behavior and a library's internals: test only how the project
  uses a library.
- Prisma itself or the generated migrations.

## Structure

- A test imports what it uses from `'vitest'` (`describe`, `test`, `expect`, `vi`, ...): there are no
  globals.
- A `describe` label names the unit (`validateEnv`, `HealthStatus`); a `test` label says the behavior
  (`names every invalid variable`).
- A package's Vitest setup file is `vitest.setup.ts` in the package root, next to `vitest.config.ts`;
  test helpers stay in `testing/`.
- Shared test helpers of the web app live in `src/shared/testing/`: rendering with the providers, a
  `fetch` stub (`stubFetchHandler` answers by request; `errorResponse`, `fillField`), the `Request` origin stub
  that `vitest.setup.ts` installs, and `fakeSocket`, which replaces `socket.io-client` there (`serverConnects`, `serverEmits`); it also stubs `fetch` with an anonymous `401` before each test, so
  the session restore of `Providers` never reaches the network. A helper that needs the app's router (`renderRoute`) lives in `src/app/testing/`,
  because `shared` must not import from `app`.
- The stubs and fixtures of one feature live in `features/<name>/testing/`, exported through its
  `testing/index.ts` (only what is imported from outside the folder) and imported as
  `@features/<name>/testing`. A `testing/` folder is test-only: a spec of any layer may import any
  feature's `testing/`, production code never does, and a feature's production `index.ts` never
  re-exports it. `shared/testing/` holds generic helpers only.
- Query the page as a user does: `getByRole` with a name, then `getByLabelText`, then `getByText`;
  a test id is the last resort. Use `findBy*` or `waitFor` for what appears later, never a fixed
  timeout.

## Coverage

- `pnpm test:coverage` runs the suite of every package with v8 coverage of `src` (no specs, test
  helpers, entry files or generated code); the API covers its `unit` project. A missed line or branch
  is read in `coverage/index.html`.
- No coverage threshold: a gap is a question of behavior, not of a number. The memo cache branches
  React Compiler adds to components are not behavior and stay uncovered.

## Mocking

- Mock what is outside the unit: `fetch` in a web service test, the database service in an API e2e
  test, timers and the clock (`vi.useFakeTimers`) for anything that depends on time. A unit test
  never calls a real network or a real database.
- An API test that calls a rate-limited route gives the app its own throttler storage
  (`overrideProvider(ThrottlerStorage)`) and empties it before each test; the window is crossed by
  faking only `Date`, never by waiting.
- API tests hash with the cheapest argon2 parameters (`setup-argon2.ts` wraps `hash` in both projects;
  a spec that mocks `argon2` itself wraps the real module with `withCheapArgon2`): the production
  defaults starve the CPU when several test runs share a machine. The services keep the library
  defaults; a timeout is never the fix for a slow test.
- A test never depends on `.env`: it passes the values it needs.
- An integration test runs against the database it was pointed at through `DATABASE_URL`, never the
  author's dev data by accident; data for a test is created by the test, not by a shared dump.
- An integration test reads and counts only its own data (`where` its user, workspace or id; never a bare
  `count()` or a `total` over a shared table), and each integration spec has its own `EMAIL_DOMAIN`:
  a cleanup by domain deletes the accounts of every file that shares it.
- Integration files run one at a time (`fileParallelism: false`): they share one Redis, and its Socket.IO
  adapter joins the apps of every file into one cluster, so a file that closes its apps stalls
  `fetchSockets` (presence) of another for seconds.
- Keep a mock small and explicit.
- A test is changed only when the behavior it describes changed on purpose; none is deleted or
  skipped to make a change pass.
