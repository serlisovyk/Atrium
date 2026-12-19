# Map: API, base folders

`apps/api`: the entry, shared code, cross-cutting modules, the database, tests and tooling. The index is `README.md`.

| Folder / file                 | Holds                                                                    |
| ----------------------------- | ------------------------------------------------------------------------ |
| `src/main.ts`                 | the entry: app, `setupApp`, `setupSocketAdapter`, port                   |
| `src/app.module.ts`           | the root module: config, the groups, cross-cutting modules               |
| `src/modules/<group>/`        | `identity`, `workspaces`, `tracker`, `admin`: a folder per feature       |
| `src/common/config/`          | `ConfigModule`, env schema and constants, `validateEnv`                  |
| `src/common/events/`          | `EventsModule`: the bus of the internal events                           |
| `src/common/errors/`          | `AllExceptionsFilter`, status-to-code map, `ErrorResponseDto`            |
| `src/common/jwt/`             | `JwtModule` of the access token                                          |
| `src/common/throttler/`       | `ThrottlerModule`, `RateLimit`, `RateLimitDocs`: the request limit       |
| `src/common/failure-limiter/` | `FailureLimiter` and its module: the failure counters                    |
| `src/common/prisma/`          | `PrismaService`, `PrismaModule`, `isUniqueConstraintError`               |
| `src/common/redis/`           | `RedisService`, `RedisCounter`, `RedisIoAdapter`                         |
| `src/common/queue/`           | `QueueModule`: BullMQ connection and defaults                            |
| `src/shared/request-context/` | `X-Tab-Id` and `X-Request-Id` of a request                               |
| `src/common/logger/`          | `LoggerModule.forRoot(paths)`; hidden paths in `app.constants.ts`        |
| `src/shared/`                 | `setup/` (app, proxy, headers, Swagger, sockets), `constants/`, `utils/` |
| `src/shared/sql/`             | SQL fragments two modules share (`toRankValues`)                         |
| `src/modules/system/`         | `GET /api/v1` and the health check                                       |
| `src/modules/maintenance/`    | queue `maintenance`: worker, schedule, `MaintenanceService`              |
| `src/modules/admin/`          | `accounts/` (`/admin/users`, `/admin/audit`), `jobs/`; `@ServerAdmin()`  |
| `src/modules/realtime/`       | the Socket.IO gateway, `RealtimeService`, `listeners/`, presence         |
| `src/modules/notifications/`  | `/notifications`; queue `notify`: listeners, worker, dispatch            |
| `src/modules/saved/`          | `/saved`: `SavedService`, `listeners/` (clean-up)                        |
| `prisma/`                     | `schema.prisma`, `models/` (a file per model), `migrations/`             |
| `tests/`                      | `e2e/`, `integration/`, `unit/`, helpers in `support/`                   |
| `.swcrc`, `nest-cli.json`     | the build: SWC to CommonJS in `dist`                                     |
| `vitest.config.mts`           | the test projects `unit` and `integration`                               |

- Scripts: `apps/api/package.json`; the console entries are in `src/scripts/`.
- `test` runs unit and e2e tests (no database); `test:integration` needs a migrated `DATABASE_URL`.
- `postinstall` runs `prisma generate` into the git-ignored `src/common/prisma/generated`; rerun it after a schema change.
