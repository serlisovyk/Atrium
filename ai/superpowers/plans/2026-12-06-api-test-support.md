# API test support

**Goal:** MY-446: the setup of the API tests lives in one place, and no spec in `apps/api/tests` is
much longer than 400 lines. No new test, no change of API behavior, so no spec.

**Decisions:** `api-tests-outside-src` (the kinds and the folder stay as they are). No new record:
the choices below are a convention that `ai/rules/testing.md` carries.

## Baseline

Before any change, in a throwaway container, `JWT_ACCESS_SECRET` in the shell (the integration run
needs it today; this plan moves it into a setup file).

| Run                              | Tests | Files |
| -------------------------------- | ----- | ----- |
| `pnpm --filter @atrium/api test` | 550   | 21    |
| `test:integration`               | 146   | 11    |

Unit and e2e, per file: account 64, admin 37, auth 93, invite-link 21, invites 51, members 51,
password-reset 28, system 16, workspace-delete-transfer 26, workspace-member 42, workspaces 33;
`unit/` 88 in ten files. Integration: account 12, admin 15, auth 33, invite-link 9, invites 12,
members 10, password-reset 12, prisma 4, workspace-delete-transfer 11, workspace-member 15,
workspaces 13.

The counts are Vitest's own (each `test.each` case counts). After the refactor each area has the
same total, and the sum of a split file's parts equals the old file.

## What is copied today

- Every e2e file stubs `DATABASE_URL` and `JWT_ACCESS_SECRET` in `vi.hoisted`, builds `AppModule`
  with `setupApp`, replaces `PrismaService`, and writes its own fake Prisma (nine files, nine
  different shapes of the same models: `user`, `refreshToken`, `workspace`, `membership`, `invite`,
  `passwordResetLink`).
- The path constants, `registerUser`, `readRefreshToken`, the cookie name and the session id are
  copied between the files. `auth.e2e.spec.ts` has its own `generateToken` and `hashToken`.
- Every integration file builds the app with its own `ThrottlerStorage`, has its own `registerUser`,
  `createTeam`, `addMember` and an `afterAll` that deletes its rows by email domain.

## Choices made in this plan

The author accepted every recommendation below (2026-12-06), and no record in `ai/decisions/` is
written.

Each is a question for the author (they are the open points of the issue); the recommended answer is
the one the plan follows.

1. **Folder name: `apps/api/tests/support/`.** The name the issue suggests. The other package's
   helpers are in `testing/`, but `tests/testing/` reads badly, and `support` says what it holds.
   Reached by relative import (`../support` from `e2e/`, `../../support` from `e2e/auth/`: two
   levels at most), so no new path alias.
2. **One fake Prisma, in memory, for every e2e file** (`support/fake-prisma.ts`): the stores
   (`users`, `refreshTokens`, `workspaces`, `memberships`, `invites`, `passwordResetLinks`, the last
   opened workspace) and `vi.fn` delegates whose behavior is the union of what the nine fakes do
   now, with one small `where` matcher (equality, `not`, `in`, `gt`, `null`, a relation by `slug`)
   instead of one hand-written filter per method. `resetFakePrisma()` clears the stores and every
   call record. The alternative, keeping a fake per feature and sharing only the app, leaves the
   copies the issue is about. `admin` answers a canned page and total (two rows, 41) today: it keeps
   that by overriding `findMany` and `count` of the shared fake in its own `beforeEach`; nothing
   about those tests changes.
3. **Which files split.** Decided by measuring after the preamble moves out: `auth` (1462 lines,
   eight groups) becomes
   `e2e/auth/{register,login,refresh-cookie,refresh,logout,me,rate-limits,openapi}`; the `account`,
   `members` and `invites` e2e files (838, 724, 720 lines now) split by endpoint into folders of the
   same name if they are still over about 400; `auth.integration.spec.ts` (580) splits into
   `integration/auth/` in two parts. The rest are under 400 after the move and stay flat. A split
   file keeps the `describe` and every `test` unchanged.
4. **Env stubs in `setupFiles`.** `support/setup-env.ts` for the `unit` project (also runs `e2e`)
   sets the stub `DATABASE_URL` and `JWT_ACCESS_SECRET`. The `integration` project gets
   `support/setup-integration-env.ts` that sets only `JWT_ACCESS_SECRET` and only when it is unset,
   so the container's `DATABASE_URL` is never replaced, and the run no longer needs the secret in
   the shell. A file that needs another value (`ADMIN_EMAIL`) keeps its own `vi.hoisted` stub.
5. **Helper API.** `createTestApp({ config?, ... })` in `support/test-app.ts`: `AppModule` +
   `setupApp` + the fake Prisma + a fresh `ThrottlerStorage`; `config` overrides keys of
   `ConfigService` (`auth.adminEmail`, `app.isProduction`) through the same two-pass build `admin`
   and `auth` do now. It returns `{ app, server, jwtService, throttlerStorage }`.
   `system.e2e.spec.ts` keeps the real `PrismaService` (it spies `isDatabaseUp`): the helper takes
   `prisma: false` for it. Request helpers in `support/requests.ts`: `API_PATHS`, `registerUser`,
   `bearer`/`tokenOf`, `readRefreshToken`, `refreshCookie`. Integration, in
   `support/integration.ts`: `createIntegrationApp`, `registerUser`, `createWorkspace`, `addMember`,
   `deleteTestData(emailDomain)`. A constant used by one file stays in that file.
6. **`generateToken` and `hashToken`** come from `src/shared/utils` (`@shared/utils`); the copies in
   `auth.e2e.spec.ts` go.

## As built

Where the work differs from the choices above:

- The fake Prisma is a folder, `support/fake-prisma/` (`types`, `query`, `model`, `index`), to stay
  under 400 lines. It is one generic in-memory model per table (`where`, `select`, `orderBy`, unique
  keys, `P2002` / `P2025`), not a copy of each old fake; a failed transaction restores every row.
  `admin` still overrides `findMany` and `count`.
- `createTestApp` takes `hasFakeDatabase: false` for `system`, and `controllers` for the probe route
  of `workspace-member`. `seed.ts` holds `addUser`, `addWorkspace`, `join`, `seedTeam`.
- The integration helpers are `createIntegrationHelpers(getServer, getPrisma, emailDomain)`: it
  returns `registerUser`, `createWorkspace`, `createTeam`, `addMember`, `deleteTestData`, so a spec
  has no wrappers.
- The `admin` and `workspace-member` e2e specs were still about 430 lines after the move and split
  too (`e2e/admin/`, `e2e/workspace-member/`). `auth.integration` splits into `register-login` and
  `refresh-logout`.
- `ai/map.md` needed no cut: the `tests/` row names `support/` in the same width.

## Tasks

Commits on `my-446-api-test-support`; each leaves both runs green with the baseline counts.

1. **Docs.** This plan (`docs:`).
2. **Env setup and the e2e app.** `setup-env.ts`, the Vitest `setupFiles`, `createTestApp`,
   `requests.ts`; the three smallest files (`system`, `workspaces`, `workspace-member`) move onto
   them (`refactor:`).
3. **Fake Prisma.** `fake-prisma.ts`; every remaining e2e file moves onto it, one commit per area so
   a failure points at one place (`refactor:`).
4. **Split the e2e specs** over 400 lines by endpoint (`refactor:`), `auth` first.
5. **Integration.** `setup-integration-env.ts`, `integration.ts`, the eleven files move onto it,
   `auth` splits (`refactor:`).
6. **Docs.** `ai/rules/testing.md`: where the API test helpers live; a spec over about 400 lines
   splits by endpoint. `ai/map.md`: the `tests/support/` folder (the staged blob stays at most 12288
   bytes, trimmed only if it is over) (`docs:`).

## Verification

- Counts: both runs per file and in total against the baseline; the sum of a split file's parts
  equals the old count.
- Mutation check of two or three moved tests (break the code, see the test fail, restore): one for
  the fake Prisma (a unique-email conflict), one for a split auth file (refresh rotation), one for
  `createTestApp` config (the admin guard).
- `wc -l` of every file in `apps/api/tests`: at most about 400.
- The checks of `AGENTS.md`; the integration run on its own container. No manual API call: no
  endpoint changes.
