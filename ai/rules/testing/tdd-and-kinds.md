# Testing: TDD and kinds of tests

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

| Kind        | File                          | Runs in                     | Covers                         |
| ----------- | ----------------------------- | --------------------------- | ------------------------------ |
| Unit        | `<file>.spec.ts`, next to it  | `pnpm test`                 | pure logic, schemas, utilities |
| Component   | `<file>.spec.tsx`, next to it | `pnpm test` (jsdom)         | what the user sees and can do  |
| API unit    | `apps/api/tests/unit/`        | `pnpm test`                 | pure functions with many cases |
| API e2e     | `apps/api/tests/e2e/`         | `pnpm test`                 | the assembled app, in-process  |
| Integration | `apps/api/tests/integration/` | `test:integration` of api   | the API against real services  |
| Browser     | `apps/web/e2e/*.e2e.spec.ts`  | `test:e2e`, not `pnpm test` | the few flows listed below     |

- `pnpm test` needs no database and no Docker: integration tests are excluded from it.
- On a branch the integration specs run through `test:integration:affected`: only the specs the
  changed files map to (`apps/api/README.md` lists what selects the whole suite). `main` after the
  merge and CI run the full `test:integration`.
- The tests of `apps/backup` lie the same way in its `tests/`; its integration spec is described in
  its README.
- **API tests live in `apps/api/tests/`, never in `src`**, by kind, mirroring `src/modules`:
  `e2e/<group>/<feature>/`, `integration/<group>/<feature>/`, `unit/<group>/`: a folder when the
  feature has several specs, a file named after it when one (`unit/identity/auth.utils.spec.ts`);
  the specs of `common` stay outside the groups. A service, a guard, a filter or a controller is
  tested through HTTP in e2e, not as a unit; a unit test is for a pure function (`validateEnv`,
  `toErrorCode`) or for a method no route calls (`WorkspaceAccessService`, an owner's method that
  other modules call), built over the shared fake. The other packages keep their tests next to the
  code.
- An API e2e test builds the app from `AppModule` with the same prefix, filter and pipes as the real
  entry, replaces what is outside the process (the database service) with the shared fake and calls
  it over HTTP in-process. The helpers listen on one loopback port (`0`) per app and
  `setup-keep-alive.ts` makes `supertest` reuse its connection: a connection per request exhausts
  the ports of the machine (Windows keeps each closed one for minutes) when several runs share it.
- **API test helpers live in `apps/api/tests/support/`**, never in a spec, in folders: `setup/`
  (Vitest setup files, `TEST_ENV`), `app/` (`createTestApp({ adminEmails })` over the one in-memory
  fake Prisma, the integration app, `overrideConfig`, `withoutQueues`), `fakes/`, `fake-prisma/`
  (rows are `db`, `resetFakePrisma` empties them), `seed/` (per domain; `seedTeam()` returns
  `{ teamId, users }`), `http/` (`API_ROUTES`, the `api` client, `errorCodeOf`), `integration/`
  (`createIntegrationHelpers`: users, teams, `uniqueEmail`, `logIn`, `roleOf`; `createProject`,
  `createTask`; `query-count.ts` proves a query count does not grow with the rows), `realtime/`,
  `domain/` (reads of one domain) and `constants.ts` (`TEAM_SLUG`, `PROJECT_KEY`, `UNKNOWN_ID`,
  `PASSWORD`, `USER_NAME`, `ROLE_ORDER`): a repeated literal is taken from there, not typed again.
  **A helper two specs need lives in support**; one name per action (the fake Redis resets
  `resetFakeRateLimits`, the real one `resetRedisRateLimits`). A spec takes `generateToken` /
  `hashToken` from `@shared/utils`. A helper only one spec uses stays in that spec, under a name
  that says what it does, not the name of a support helper.
- A file in `apps/api/tests` is at most 400 lines, blank lines and comments counted (`max-lines` in
  `pnpm lint`, no exception). A longer spec splits by endpoint or scenario into a folder of the
  feature (`e2e/tracker/tasks/update/fields.e2e.spec.ts`): each part keeps its own app lifecycle,
  and a helper two parts use goes to `support/domain/` with `api` as its first argument, never
  copied.
- A spec of a module sits in the folder named after the module of `src/modules`
  (`integration/tracker/labels/`, `unit/identity/sessions/`): `test:integration:affected` finds it
  there.
- Playwright covers only the flows unit tests cannot: login, joining by an invite link in a second
  browser, moving a card on the board, auto-scheduling, collaborative editing in two tabs. Another
  scenario needs the author's explicit yes; anything a unit or component test can prove stays out of
  the browser suite.
- The scenarios check accessibility with `expectNoBlockingViolations` (axe, both colour schemes):
  the sign-in page, the board and a task dialog. It runs once the screen shows its data. A violation
  is fixed; an exemption is one rule on one element, listed in the helper with its reason.
- A browser scenario prepares its data through the API, never the UI, and parses each answer with
  its shared schema. The browser's traffic reaches the API through the Vite proxy (pinned to the
  IPv4 loopback in the config) and shares its per-address rate limits (registration: 3 an hour), so
  a scenario that registers users seeds them straight at the IPv6 loopback (`seedBoard`). The split
  stays while the limits are per address and the browser reaches the API through the Vite proxy; CI
  shares one Redis between all scenarios of a run, so it needs the split as well.
- Waits are on state, never a pause: the presence of the other tab says its socket has joined the
  room. The first visit to the cold Vite server may reload the page once it has optimized a
  dependency of a lazy route and abort a navigation in flight, so a scenario retries its navigation
  (`toPass`) and has a longer timeout.
