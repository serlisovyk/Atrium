# Map: API

`apps/api`. The index is `ai/map.md`. Paths, bodies, status codes and who may call a route are in
the OpenAPI document: Swagger UI at `GET /docs`, the document at `/openapi.json`. A module row names
its routes and its guard.

| Folder / file                   | Holds                                                                            |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `src/main.ts`                   | the entry: the app, `setupApp`, the port from `getEnv`                           |
| `src/app.module.ts`             | the root module: the list of modules, `ConfigModule` first                       |
| `src/common/config/`            | `ConfigModule`, `validateEnv`, env schema, `AppEnv`, `getEnv`                    |
| `src/common/errors/`            | `AllExceptionsFilter`, status-to-code map, `ErrorResponseDto`                    |
| `src/common/jwt/`               | `JwtModule` of the access token: secret, `ACCESS_TOKEN_TTL`                      |
| `src/common/throttler/`         | `ThrottlerModule` (in-memory), `RateLimit`, `FailureLimiter`                     |
| `src/common/prisma/`            | `PrismaService`, `PrismaModule`, `isUniqueConstraintError`                       |
| `src/common/redis/`             | `RedisService` (ioredis, lazy, `isUp`), `RedisModule`                            |
| `src/common/request-context/`   | the `X-Tab-Id` of a request in an `AsyncLocalStorage`: `getTabId`                |
| `src/shared/`                   | `setup/` (`setupApp`, `setupSwagger`), `constants/`, `types/`, `utils/`          |
| `src/modules/system/`           | `GET /api/v1`, `/health` (database, Redis): controller, service                  |
| `src/modules/auth/`             | register, login, refresh, logout, `me`; `AuthGuard`, `@Public`                   |
| `src/modules/account/`          | `GET`, `PATCH` account, `POST` `password`, `logout-all`                          |
| `src/modules/admin/`            | `/admin`: `@ServerAdmin()` guard, users, ban, unban, audit                       |
| `src/scripts/`                  | `admin-reset-link.ts`: the console reset link of the admin                       |
| `src/modules/audit/`            | `AuditService`: `record` in the action's transaction, reads                      |
| `src/modules/workspaces/`       | CRUD, `transfer`, `audit`; `@WorkspaceMember`, `CurrentWorkspace`                |
| `src/modules/members/`          | members of a workspace: list, change a role, remove, leave                       |
| `src/modules/invites/`          | invite links: create, list, revoke, preview, join; hash only                     |
| `src/modules/projects/`         | projects: CRUD, archive, default or copied statuses                              |
| `src/modules/projects/guests/`  | guests of a project: list, add, remove; part of `ProjectsModule`                 |
| `src/modules/statuses/`         | statuses of a project: list, add, edit, move, delete                             |
| `src/modules/labels/`           | labels of a project: list, add, edit, delete                                     |
| `src/modules/tasks/`            | tasks: filtered list, create, open, change, move, delete, subtasks               |
| `src/modules/tasks/board/`      | the board of a project: `BoardController`, a controller of `TasksModule`         |
| `src/modules/tasks/comments/`   | comments of a task: list, add, change, delete                                    |
| `src/modules/tasks/feed/`       | the feed of a task: events and comments merged by time, a cursor                 |
| `src/modules/tasks/history/`    | `TaskHistoryService`: `record` events in the change's transaction                |
| `src/modules/realtime/`         | Socket.IO gateway, `RedisIoAdapter`, `RealtimeService`: events, revoke, presence |
| `src/modules/password-reset/`   | reset links: public check and reset; the admin makes the link                    |
| `src/modules/{users,sessions}/` | `UsersService`, `SessionsService` (refresh tokens); no routes                    |
| `prisma/`                       | `schema.prisma`, `models/` (a file per model), `migrations/`                     |
| `tests/`                        | tests: `e2e/`, `integration/`, `unit/`, helpers in `support/`                    |
| `.swcrc`, `nest-cli.json`       | the build: SWC to CommonJS in `dist`, with decorator metadata                    |
| `vitest.config.mts`             | tests: SWC, path aliases, projects `unit`, `integration`                         |

- Scripts: `dev` (watch), `build`, `start`, `admin:reset-link` (built, needs `ADMIN_EMAIL` and `WEB_URL`), `typecheck`, `test` (unit and e2e, no
  database), `test:watch`, `test:integration` (`DATABASE_URL` from the shell, migrated; `REDIS_URL` defaults to local).
- `dev` and `start` read `apps/api/.env` when the file exists; a variable already set wins.
- `postinstall` runs `prisma generate` into the git-ignored `src/common/prisma/generated`; rerun it after a schema change.
