# Map: API, base folders

`apps/api`: the entry, shared code, cross-cutting modules, the database, tests and tooling. The index is `README.md`.

| Folder / file                 | Holds                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------ |
| `src/main.ts`                 | the entry: the app, `setupApp`, `setupSocketAdapter`, the port                       |
| `src/app.module.ts`           | the root module: `ConfigModule`, the three groups, the cross-cutting modules         |
| `src/modules/<group>/`        | `identity`, `workspaces`, `tracker`: a folder per feature and `<group>.module.ts`    |
| `src/common/config/`          | `ConfigModule`, `validateEnv`, env schema, `AppEnv`, `getEnv`                        |
| `src/common/events/`          | `EventsModule`: `@nestjs/event-emitter`, the bus of the internal events              |
| `src/common/errors/`          | `AllExceptionsFilter`, status-to-code map, `ErrorResponseDto`                        |
| `src/common/jwt/`             | `JwtModule` of the access token: secret, `ACCESS_TOKEN_TTL`                          |
| `src/common/throttler/`       | `ThrottlerModule` (Redis storage), `RateLimit`, `RateLimitDocs`: the request limit   |
| `src/common/failure-limiter/` | `FailureLimiterModule`, `FailureLimiter` (Redis), `TooManyFailuresException`         |
| `src/common/prisma/`          | `PrismaService` (`db`, `runTransaction`), `PrismaModule`, `isUniqueConstraintError`  |
| `src/common/redis/`           | `RedisService` (ioredis, lazy, `isUp`), `RedisCounter`, `RedisIoAdapter`             |
| `src/common/queue/`           | `QueueModule`: BullMQ on its own connection, key prefix, default job options         |
| `src/common/request-context/` | the `X-Tab-Id` and `X-Request-Id` of a request in an `AsyncLocalStorage`             |
| `src/common/logger/`          | `LoggerModule` (`nestjs-pino`): the request line, redaction, `LOG_STREAM`            |
| `src/shared/`                 | `setup/` (app, proxy, headers, Swagger, sockets), `constants/`, `utils/`             |
| `src/modules/system/`         | `GET /api/v1`, `/health` (database, Redis): controller, service                      |
| `src/modules/maintenance/`    | queue `maintenance`: worker, nightly schedule; `MaintenanceService` runs the jobs    |
| `src/modules/jobs/`           | `/admin/jobs` (`@ServerAdmin()`): schedulers and last runs of the queues, manual run |
| `src/modules/realtime/`       | Socket.IO gateway, `RealtimeService`, `listeners/`: bus events to sockets, presence  |
| `src/modules/notifications/`  | `/notifications`; queue `notify`: listeners, worker, dispatch; `publish` collapses   |
| `src/modules/saved/`          | `/saved`: save, remove, list; `SavedService` (`isSaved`); `listeners/`: clean-up     |
| `prisma/`                     | `schema.prisma`, `models/` (a file per model), `migrations/`                         |
| `tests/`                      | tests: `e2e/`, `integration/`, `unit/`, helpers in `support/`                        |
| `.swcrc`, `nest-cli.json`     | the build: SWC to CommonJS in `dist`, with decorator metadata                        |
| `vitest.config.mts`           | tests: SWC, path aliases, projects `unit`, `integration`                             |

- Scripts: `dev` (watch), `build`, `start`, `admin:reset-link` (built, needs `ADMIN_EMAIL` and `WEB_URL`), `demo:seed` (built, `--reset`), `maintenance:run` (built, every job at once, no queue), `typecheck`, `test` (unit and e2e, no
  database), `test:watch`, `test:integration` (`DATABASE_URL` from the shell, migrated; `REDIS_URL` defaults to local).
- `dev` and `start` read `apps/api/.env` when the file exists; a variable already set wins.
- `postinstall` runs `prisma generate` into the git-ignored `src/common/prisma/generated`; rerun it after a schema change.
