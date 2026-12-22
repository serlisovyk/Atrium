# API tests: support layout, shared helpers and constants

**Goal:** MY-778. `tests/support` is 26 files in one list, and the specs still rewrite the same
helpers (`createApp`, `seedTeam` with a mutable `teamId`, `createProject`, `createTask`, `logIn`,
`codeOf`, `uniqueEmail`, `roleOf`, `spyOnBus`/`emitted`, `UNKNOWN_ID`) and repeat magic values
(`'WEB'`, `'team'`, `'Ada Lovelace'`). No spec: no behavior of the API changes; the number of tests
stays the same.

## Counts before (the rule of this task: unchanged after)

| Suite                                        | Test Files | Tests |
| -------------------------------------------- | ---------- | ----- |
| `pnpm --filter @atrium/api test` (unit, e2e) | 254        | 3160  |
| `pnpm --filter @atrium/api test:integration` | 76         | 698   |

## Layout of `tests/support`

| Folder         | Holds                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `setup/`       | Vitest `setupFiles` and `globalSetup`, `TEST_ENV`, database url and worker resources           |
| `app/`         | `create-test-app`, `create-integration-app`, `override-config`, `queues`, `log-capture`, Redis |
| `fakes/`       | `fake-redis`, cheap argon2, audit-log SQL fake, bus spy                                        |
| `fake-prisma/` | stays where it is: MY-780 rewrites it                                                          |
| `seed/`        | one file per domain: users, workspaces, projects, tasks, sprints, templates, time              |
| `paths/`       | the URL builders of the tracker (tasks, sprints, labels, templates, time reports) and auth     |
| `http/`        | `callAs`, `sendAs`/`bearerOf`, `errorCodeOf`, the auth requests and cookie helpers             |
| `integration/` | session and team types, registration, team, members, cleanup, query counter, tracker helpers   |
| `realtime/`    | socket harness and scenes (was `realtime-events`)                                              |
| `domain/`      | `notifications`, `saved`, `watchers`: only their own reads, paths and seeds                    |
| `constants.ts` | `TEAM_SLUG`, `PROJECT_KEY`, `UNKNOWN_ID`, `PASSWORD`, `USER_NAME`, `ROLE_ORDER`                |

Small naming choices, mine (the task leaves them open):

- `createTestApp({ adminEmails })` is the option (a list, as the specs pass it), not `adminEmail`.
- `resetRateLimits` of the fake Redis becomes `resetFakeRateLimits` (and `resetFailureLimits`
  becomes `resetFakeFailureLimits`); the one of real Redis becomes `resetRedisRateLimits`.
- `seedTeam(slug = TEAM_SLUG)` returns `{ teamId, users }`; a spec takes `teamId` from it per test,
  no module-level `let teamId`.
- `watchers.ts` splits: the helpers the other specs import (`callAs`, `createProject`, `createTask`,
  `addGuest`, `workspacePath`, `taskPath`) go to `integration/`; the watcher reads stay in
  `domain/`.
- The `createApp` of `on-bus-event.decorator.spec.ts` builds a different app (a bare
  `EventsModule`): renamed `createListenerApp`, so that `createApp` exists nowhere.

## Steps

1. `refactor:` move the files into the folders above and split `seed.ts`, `tasks.ts`, `requests.ts`,
   `integration.ts` by the table; every import follows (scripted); `vitest.config.mts` paths; the
   three `ConfigService` overrides become `override-config`. Same tests, same counts.
2. `refactor:` constants: `PROJECT_KEY`, `TEAM_SLUG`, `USER_NAME`, `UNKNOWN_ID`, `PASSWORD`,
   `ROLE_ORDER` in `constants.ts`; the local `SLUG`, `KEY` and the repeated literals in the specs
   use them.
3. `refactor:` the helpers the specs copy move to support and the copies go:
   `createTestApp({ adminEmails })`, `seedTeam`, `errorCodeOf` (also in place of the inline
   `errorResponseSchema.parse(...).error.code`), `roleOf`, `spyOnBus`, `logIn`, `uniqueEmail`,
   `createProject`, `createTask`, `callAs`.
4. `docs:` `ai/rules/testing/structure-and-mocking.md` and `tdd-and-kinds.md` (the layout, «a helper
   two specs need lives in support»), one line in `ai/skills/self-review.md`, `ai/map/api/` if it
   names support files.

## Verification

- `Test Files` / `Tests` of both suites equal the table above.
- `grep` finds no declaration of `createApp`, `seedTeam`, `codeOf`, `logIn`, `uniqueEmail`,
  `roleOf`, `spyOnBus`, `emitted`, `createProject`, `createTask`, `UNKNOWN_ID` in a spec.
- The review grep of the last batch (comments, `as`, `@ts-expect-error`, `eslint-disable`) over the
  diff.
- Full integration suite on the own containers with the variables of CI, then `pnpm verify`.

## As built

- Counts after: unit 254 files / 3160 tests, integration 76 / 698, both equal to the table above.
- Also moved to `constants.ts`: `NEW_PASSWORD`, `SESSION_ID`, `ONE_SECOND_MS`; `ROLE_ORDER` is
  `Object.values(WORKSPACE_ROLE)`, and `fake-prisma/query.ts` imports it.
- `errorCodeOf` also replaces `response.body.error.code`, which now parses the envelope.
- A spec helper that returns the raw response keeps its place under a name that says so
  (`postProject`, `postTask`, `sendAs`, `createFromTemplate`); `logInFrom` takes a forwarded
  address.
- Left: `invite-link.e2e` keeps a module-level `teamId` (it seeds a workspace, not a team); the
  `ADMIN_ID`/`ADA_ID` constants of ten e2e specs are a later task.
