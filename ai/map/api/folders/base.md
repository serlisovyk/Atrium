# Map: API, base folders

`apps/api`: the entry, shared code, cross-cutting modules, the database, tests and tooling. The
index is `README.md`.

| Folder / file                       | Holds                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| `src/main.ts`                       | the entry: app, `setupApp`, `setupSocketAdapter`, port                        |
| `src/app.module.ts`                 | the root module: the common modules and the groups                            |
| `src/modules/<group>/`              | `identity`, `workspaces`, `tracker`, `admin`, `activity`, `platform`          |
| `src/common/config/`                | `ConfigModule`, env schema and constants, `validateEnv`                       |
| `src/common/events/`                | `EventsModule`: the bus of the internal events, `emitBusEvent`, `@OnBusEvent` |
| `src/common/errors/`                | `AllExceptionsFilter`, status-to-code map, `ErrorResponseDto`                 |
| `src/common/jwt/`                   | `JwtModule` of the access token                                               |
| `src/common/throttler/`             | `ThrottlerModule`, `RateLimit`, `RateLimitDocs`: the request limit            |
| `src/common/failure-limiter/`       | `FailureLimiter` and its module: the failure counters                         |
| `src/common/prisma/`                | `PrismaService`, `PrismaModule`, `isUniqueConstraintError`                    |
| `src/common/redis/`                 | `RedisService`, `RedisCounter`, `RedisIoAdapter`                              |
| `src/common/storage/`               | `StorageService` over S3, presigned POST and GET, batch removal, object keys  |
| `src/common/queue/`                 | `QueueModule`: BullMQ connection, defaults, worker logging                    |
| `src/shared/request-context/`       | `X-Tab-Id` and `X-Request-Id` of a request                                    |
| `src/common/logger/`                | `LoggerModule.forRoot(paths)`; hidden paths in `app.constants.ts`             |
| `src/shared/`                       | `setup/` (app, Swagger, sockets), `constants/`, `types/`, `utils/`            |
| `src/shared/sql/`                   | SQL fragments two modules share (`toRankValues`)                              |
| `src/modules/platform/`             | `system/` (`GET /api/v1`, health), `audit/`, `realtime/`, `maintenance/`      |
| `src/modules/admin/`                | `accounts/` (`/admin/users`, `/admin/audit`), `jobs/`; `@ServerAdmin()`       |
| `src/modules/platform/realtime/`    | the Socket.IO gateway, `RealtimeService`, `listeners/`, presence              |
| `src/modules/platform/maintenance/` | queue `maintenance`: worker, schedule, `MaintenanceService`                   |
| `src/modules/platform/files/`       | uploads, links; `cleanup/` of objects, `removal/` queue `file-removal`        |
| `platform/files/assignment/`        | takes a confirmed file for an owner, releases the replaced one                |
| `platform/files/avatars/`           | `AvatarUrlsService`: the link of the avatar of a person in an answer          |
| `platform/files/icons/`             | `IconUrlsService`: the link of the icon of a workspace or a project           |
| `platform/files/attachments/`       | `AttachmentUrlsService`: the link and the preview link of an attachment       |
| `src/modules/activity/`             | `notifications/` (`queue/`, `preferences/`, `reminders/`), `saved/`           |
| `prisma/`                           | `schema.prisma`, `models/` (a file per model), `migrations/`                  |
| `tests/`                            | `e2e/`, `integration/`, `unit/`, helpers in `support/`                        |
| `.swcrc`, `nest-cli.json`           | the build: SWC to CommonJS in `dist`                                          |
| `vitest.config.mts`                 | the test projects `unit` and `integration`                                    |

- Scripts: `apps/api/package.json`; the console entries are in `src/scripts/`; the root
  `scripts/api-affected/` maps changed files to integration specs.
- `test` runs unit and e2e tests (no database); `test:integration` migrates `DATABASE_URL` and
  copies it per worker.
- `postinstall` runs `prisma generate` into the git-ignored `src/common/prisma/generated`; rerun it
  after a schema change.
