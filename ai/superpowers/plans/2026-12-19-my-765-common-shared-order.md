# Order in `common` and `shared`

**Goal:** MY-765. `shared/` holds only what several areas use without DI; a constant or a util with
one owner lives with the owner. `common/request-context` (not a Nest module) moves to `shared/`.
`main.ts` loses its `Object.assign` and deep import, the Redis error and console-script boilerplate
is written once. Behavior does not change, so there is no spec.

## What `shared/` exports today and who uses it

"Area" is a group of `modules/` (`identity`, `tracker`, `workspaces`) or one of `system`, `audit`,
`realtime`, `notifications`, `saved`, or a folder of `common/`. Several sibling features of one
group that have no base module to hold the code (`tracker`) count as the group; the group's own base
module (`sessions`, `users` of `identity`) holds it.

| Export                                                                                                  | Used by                                         | Verdict                                               |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------- |
| `UNAUTHORIZED_MESSAGE`                                                                                  | `identity` only (auth, account, sessions)       | → `sessions.constants.ts`, exported by its `index.ts` |
| `isServerAdminEmail`                                                                                    | `identity` only (auth, admin)                   | → `users.utils.ts`, exported by its `index.ts`        |
| `isClosedCategory`, `toClosedAt`                                                                        | `tracker/tasks` and its sub-features            | → `tasks/tasks-closed.utils.ts`                       |
| `toDayStart` (and its private `toOffsetOf`)                                                             | `tracker/projects/analytics` only               | → `project-workload.utils.ts`                         |
| `SECONDS_PER_MINUTE`                                                                                    | `tracker/projects/analytics` only               | → `project-analytics.constants.ts`                    |
| `LIKE_WILDCARD_PATTERN`, `TOKEN_*`                                                                      | only the util of `shared/utils` that wraps them | leave the barrel; the util imports its file directly  |
| `API_VERSION`, `SWAGGER_DOCS_PATH`, `OPENAPI_DOCUMENT_PATH`                                             | only `shared/setup`                             | stay (the task allows `shared/setup`)                 |
| `API_NAME`, `API_PREFIX`, `RATE_LIMIT_*`, `LOG_LEVEL`, `MS_PER_*`, `DAYS_PER_WEEK`, `DAY_FORMAT_LOCALE` | several areas                                   | stay                                                  |
| swagger constants, `toDateOnly`, `toDayOf`, `DATE_ONLY_LENGTH`                                          | several `tracker` features (and `workspaces`)   | stay: `tracker` has no base module to hold them       |
| `addDays`, `escapeLikeText`, `withInitialRanks`, `generateToken`, `hashToken`                           | several areas                                   | stay                                                  |

`UNAUTHORIZED_MESSAGE` goes to `sessions`, not `auth`: `auth.service` imports `SessionsService`, so
`sessions → auth` would close a cycle between the two `index.ts`. `isClosedCategory` is imported by
`task-cascade.service` through `../tasks-closed.utils` (relative, like `tasks/active` does), not
through the `tasks` index, for the same reason.

## Design

1. **Owners.** The moves of the table, each with its test moved beside the others of its area
   (`tests/unit/closed-at.utils.spec.ts` → `tests/unit/tracker/tasks/`, the `toDayStart` cases of
   `date.utils.spec.ts` → `project-workload.utils.spec.ts`).
2. **`shared/request-context`.** `git mv` of the folder; the three importers and the test use
   `@shared/request-context`. Nothing in it imports `common/`.
3. **App options.** `shared/constants/nest.constants.ts` exports `APP_OPTIONS` (the one
   `Object.assign` and the one deep import, `bufferLogs: true`). `main.ts`:
   `NestFactory.create<NestExpressApplication>(AppModule, APP_OPTIONS)`, then reads `app.port`
   itself. `setupApp` returns `void`. `getConfigService(context)` in `common/config` replaces the
   three `get<ConfigService<AppEnv, true>>(ConfigService)` casts (`main.ts`, `setupApp`,
   `admin-reset-url.utils.ts`).
4. **Errors and Redis.** `toErrorReason(error: unknown): string` in `shared/utils/error.utils.ts`
   (`error.message || error.name` for an `Error`, `String(error)` otherwise); used by
   `redis.service`, `redis-io.adapter`, `redis-counter`, `queue.utils`, both processors and the
   console scripts. `ignoreDroppedRejections` moves to `common/redis/redis.utils.ts`.
   `RedisCounter`: `'PX'` and `'NX'` become `SET_EXPIRY_MODE` and `SET_IF_ABSENT`, the result
   indexes `HIT_COUNT_INDEX` and `HIT_TTL_INDEX` (`redis.constants.ts`), the `multi` result the
   named type `PipelineResults` (`redis.types.ts`). `queue.constants.ts`: `7 * MS_PER_DAY` becomes
   `DAYS_PER_WEEK * MS_PER_DAY`.
5. **Console scripts.** `runConsoleScript(module, logLevels, action)` in
   `shared/utils/console-script.utils.ts`: sets the Nest log levels, creates the application context
   of `module`, prints what `action(context)` returns, prints `toErrorReason(error)` to stderr and
   sets `process.exitCode = 1` on a failure, always closes the context. `admin-reset-link.ts` and
   `maintenance-run.ts` shrink to one call each.
6. **Rules.** `ai/rules/architecture/api.md` (the `shared/` criterion, `setup*` returns nothing,
   `shared/request-context`), `ai/skills/self-review.md` (a new constant in `shared` has more than
   one owner), `ai/map/api/folders/base.md`.

## Tests first (seen red)

- `tests/unit/error.utils.spec.ts`: `Error` with a message, `Error` with an empty message gives its
  name, a string, `undefined`.
- `tests/unit/console-script.utils.spec.ts`: `NestFactory.createApplicationContext` spied; prints
  the output and closes; on a thrown error prints the reason, sets the exit code and closes; a
  failed creation prints and does not try to close.
- `tests/unit/redis-io.adapter.spec.ts` (existing) covers `ignoreDroppedRejections`: no unhandled
  rejection while Redis is unreachable.
- The other moves keep their existing tests.

## Steps (each is a commit; every one builds and passes the tests)

1. `docs:` this plan.
2. `refactor:` owners of `UNAUTHORIZED_MESSAGE`, `isServerAdminEmail`,
   `isClosedCategory`/`toClosedAt`, `toDayStart`, `SECONDS_PER_MINUTE`; the barrel loses
   `LIKE_WILDCARD_PATTERN` and `TOKEN_*`.
3. `refactor:` `common/request-context` → `shared/request-context`.
4. `refactor:` `toErrorReason`, `ignoreDroppedRejections` to `redis.utils.ts`, the `RedisCounter`
   constants and type, `DAYS_PER_WEEK`.
5. `refactor:` `runConsoleScript`, `APP_OPTIONS`, `getConfigService`, `main.ts`, `setupApp` returns
   nothing.
6. `docs:` the rules, the self-review line, the map, the plans index.

## Verification

The checks of `AGENTS.md`; the API integration suite on a throwaway Postgres and Redis (CI env,
ports 15710 / 16710); the API on port 3710 called by hand: `/health`, a login, a 401
(`UNAUTHORIZED_MESSAGE` text), a refresh with no cookie, a rate-limited route (the counter), a
socket connection (the adapter), `/docs`, and both scripts (`admin-reset-link`, `maintenance-run`),
a failing one included (no database: exit code 1 and the reason on stderr).
