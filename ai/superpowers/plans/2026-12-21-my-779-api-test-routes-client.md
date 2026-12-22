# API tests: `API_ROUTES` and the `api` client

**Goal:** MY-779. A spec of the API types its paths and its requests again in every file: `*_PATH`
constants (one name means different things), local path builders, `/api/v1` literals, and wrappers
over supertest (`send`, `callAs`, `getAs`, `as`, `post`...) with an inline `Bearer ${...}`. One
table of routes and one client replace them. No behavior of the API changes; the number of tests
stays the same.

## Counts before (the rule of this task: unchanged after)

| Suite                                        | Test Files | Tests |
| -------------------------------------------- | ---------- | ----- |
| `pnpm --filter @atrium/api test` (unit, e2e) | 254        | 3168  |
| `pnpm --filter @atrium/api test:integration` | 76         | 698   |

## Author's answers (2026-12-21), final

- ESLint in `tests`: `no-restricted-syntax` on a string literal and a template literal that start
  with `/api/v1`; the exceptions are the first argument of `describe` (the selector) and
  `api-routes.ts`.
- One batch with MY-699 and MY-595; MY-595 merges after this task and moves its new specs onto
  `API_ROUTES` and `api` when it rebases.

## Design

`tests/support/http/api-routes.ts` (`API_ROUTES`, prefix from `API_PREFIX`, tests only):

- A segment that names one thing is a string (`auth.login`, `account.logoutAll`,
  `notifications.unreadCount`); one that takes an id is a function (`admin.banUser(id)`,
  `saved.task(id)`).
- A collection that is a route itself takes an optional id (`members()`, `members(userId)`,
  `statuses(id)`).
- The tree follows the URLs: `workspace(slug)` (`.members`, `.invites`, `.audit`, `.projects`...),
  its `.project(key)` (`.statuses`, `.labels`, `.sprints`, `.tasks`...), and `.task(number)`
  (`.comments`, `.links`, `.timeEntries`, `.timer`...). `slug`, `key` and `number` default to
  `TEAM_SLUG`, `PROJECT_KEY` and `1`, as the builders they replace did. A new route is one line in
  the tree: MY-595 adds `account.notificationPreferences`.
- A query string is appended by the spec to the route it extends (`${route}?kind=task`); it does not
  start with `/api/v1`, so the lint rule does not meet it.

`tests/support/http/api-client.ts` (`createApiClient(server, jwtService?)`), returned as `api` by
`createTestApp` and `createIntegrationApp`:

- `api.as(userIdOrSession)` returns `get/post/put/patch/delete(path, body?)`: a user id is signed
  into an access token with the app's `JwtService` (synchronously, so the call returns the supertest
  `Test` and `.set(...)`, `.expect(...)` chain); a `Session` brings its own token.
- `api.anonymous`, `api.withRefreshCookie(token)` as in the task, plus two I need for the specs that
  test the header itself: `api.withToken(token)` (a token made up or tampered with, sent as
  `Bearer <token>`) and `api.withAuthorization(header)` (a header that is not a well-formed bearer
  one). `Bearer` is written only in `api-client.ts`, apart from the strings of the specs about the
  header format (`me.e2e`, `invite-link.e2e`).
- `REFRESH_COOKIE_NAME` moves to `api-client.ts`; the support helpers that took `server`
  (`registerUser`, `createProject`, `listAs`, `createIntegrationHelpers`...) take `api` instead; the
  realtime harness exposes `api` and `routesOf(scene)`.

The old homes go: `support/paths/`, `support/http/bearer.ts` (`sendAs`, `bearerOf`),
`support/http/call-as.ts`.

## Steps

1. `refactor:` `API_ROUTES`, the `api` client, `createTestApp` and `createIntegrationApp` return it
   (additive).
2. `refactor:` the unit and e2e specs and `http/auth.ts` move onto them; their local wrappers,
   `*_PATH` and builders go.
3. `refactor:` the integration specs, the integration support (`helpers`, `tracker`, `domain`, the
   realtime harness) move onto them; `paths/`, `bearer.ts` and `call-as.ts` are deleted.
4. `build:` the ESLint rule (this block only in `eslint.config.js`).
5. `docs:` `ai/rules/testing/structure-and-mocking.md` (path from `API_ROUTES`, request through
   `api`), `tdd-and-kinds.md` (the layout of `http/`), a line in `ai/skills/self-review.md`,
   `ai/map/api/` if it names the removed files.

## How accurate the lint rule can be

Two selectors in `no-restricted-syntax`, for `apps/api/tests/**/*.ts` with `api-routes.ts` ignored:
`Literal[value=/^\/api\/v1/]` and `TemplateLiteral[quasis.0.value.raw=/^\/api\/v1/]`, each with
`:not(CallExpression[callee.name='describe'] > X:first-child)` for the selector of a `describe`.
Tried on a probe (`describe('/api/v1/x')` passes; a constant, a template, and a
`test('/api/v1/...')` title are reported). It catches a path that starts with `/api/v1`; a path
built as `${ROOT}/x` or `PREFIX + '/x'` is not seen, which review (`self-review.md`) covers. The
`describe` titles of the specs (`'POST /api/v1/...'`) start with the method and are not matched
either.

## Verification

- `Test Files` / `Tests` of both suites equal the table above.
- `grep` finds in `tests`: no `_PATH`, no path builder, no `request(` outside `api-client.ts` and
  `setup-keep-alive.ts`, no `Bearer` outside `api-client.ts` (and the header-format specs).
- The review grep of the last batch (comments, `as`, `@ts-expect-error`, `eslint-disable`) over the
  diff.
- Full integration suite on the own containers with the variables of CI, then `pnpm verify`.

## As built

- Counts after: unit 254 files / 3168 tests, integration 76 / 698, both equal to the table above.
- The caller also has `options` (the preflight test of `origin.e2e`); `API_ROUTES` also has `root`,
  `health`, `missing` and `probe` for the specs that call a route that is not a feature one.
- `Bearer` stays in the strings of `me.e2e` and `invite-link.e2e` (the header format is their
  subject, sent through `api.withAuthorization`); `import type request` stays where
  `request.Response` is a type.
- The lint rule also keeps `NO_INTERSECTION_WITH_LITERAL`, which `apps/api/tests` already had.
