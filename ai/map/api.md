# Map: API

`apps/api`. The index is `ai/map.md`. Paths, bodies, status codes and who may call a route are in
the OpenAPI document: Swagger UI at `GET /docs`, the document at `/openapi.json`. A module row names
its routes and its guard.

| Folder / file                            | Holds                                                                               |
| ---------------------------------------- | ----------------------------------------------------------------------------------- |
| `src/main.ts`                            | the entry: the app, `setupApp`, `setupSocketAdapter`, the port                      |
| `src/app.module.ts`                      | the root module: `ConfigModule`, the three groups, the cross-cutting modules        |
| `src/modules/<group>/`                   | `identity`, `workspaces`, `tracker`: a folder per feature and `<group>.module.ts`   |
| `src/common/config/`                     | `ConfigModule`, `validateEnv`, env schema, `AppEnv`, `getEnv`                       |
| `src/common/errors/`                     | `AllExceptionsFilter`, status-to-code map, `ErrorResponseDto`                       |
| `src/common/jwt/`                        | `JwtModule` of the access token: secret, `ACCESS_TOKEN_TTL`                         |
| `src/common/throttler/`                  | `ThrottlerModule` (in-memory), `RateLimit`, `RateLimitDocs`: the request limit      |
| `src/common/failure-limiter/`            | `FailureLimiterModule`, `FailureLimiter`, `TooManyFailuresException`: failed logins |
| `src/common/prisma/`                     | `PrismaService`, `PrismaModule`, `isUniqueConstraintError`                          |
| `src/common/redis/`                      | `RedisService` (ioredis, lazy, `isUp`), `RedisModule`, `RedisIoAdapter`             |
| `src/common/request-context/`            | the `X-Tab-Id` of a request in an `AsyncLocalStorage`: `getTabId`                   |
| `src/shared/`                            | `setup/` (app, security headers, Swagger, socket adapter), `constants/`, `utils/`   |
| `src/modules/system/`                    | `GET /api/v1`, `/health` (database, Redis): controller, service                     |
| `src/modules/identity/auth/`             | register, login, refresh, logout, `me`; `AuthGuard`, `@Public`                      |
| `src/modules/identity/account/`          | `GET`, `PATCH` account, `POST` `password`, `logout-all`                             |
| `src/modules/identity/admin/`            | `/admin`: `@ServerAdmin()` guard, users, ban, unban, audit                          |
| `src/scripts/`                           | `admin-reset-link.ts`: the console reset link of the admin                          |
| `src/modules/audit/`                     | `AuditService`: `record` in the action's transaction, reads                         |
| `src/modules/workspaces/access/`         | `WorkspaceAccessService` (leaf, global), `@WorkspaceMember`, `CurrentWorkspace`     |
| `src/modules/workspaces/workspaces/`     | CRUD, `transfer`, `audit`                                                           |
| `src/modules/workspaces/members/`        | members of a workspace: list, change a role, remove, leave                          |
| `src/modules/workspaces/invites/`        | invite links: create, list, revoke, preview, join; hash only                        |
| `src/modules/tracker/projects/`          | projects: CRUD, archive, default or copied statuses                                 |
| `src/modules/tracker/projects/access/`   | `ProjectAccessService`: `findVisible`, `findForWrite`, `canSee`; a leaf             |
| `src/modules/tracker/projects/guests/`   | guests of a project: list, add, remove; part of `ProjectsModule`                    |
| `src/modules/tracker/statuses/`          | statuses of a project: list, add, edit, move, delete                                |
| `src/modules/tracker/labels/`            | labels of a project: list, add, edit, delete                                        |
| `src/modules/tracker/sprints/`           | sprints of a project: CRUD, start, complete                                         |
| `src/modules/tracker/tasks/`             | tasks: `TasksService`, `TasksMoveService` write; `TasksReadService` reads           |
| `src/modules/tracker/tasks/board/`       | the board of a project: `BoardController`, `BoardService` of `TasksModule`          |
| `src/modules/tracker/tasks/my/`          | my tasks of a workspace: `MyTasksController`, `MyTasksService` of `TasksModule`     |
| `src/modules/tracker/tasks/comments/`    | comments of a task: list, add, change, delete                                       |
| `src/modules/tracker/tasks/feed/`        | the feed of a task: events and comments merged by time, a cursor                    |
| `src/modules/tracker/tasks/history/`     | `TaskHistoryService`: `record` events in the change's transaction, a feed page      |
| `src/modules/tracker/tasks/cascade/`     | `TaskCascadeService`: the task writes a status or a member change causes; a leaf    |
| `src/modules/realtime/`                  | Socket.IO gateway, `RealtimeService`: events, revoke, presence                      |
| `src/modules/identity/password-reset/`   | reset links: public check and reset; the admin makes the link                       |
| `src/modules/identity/{users,sessions}/` | `UsersService`, `SessionsService` (refresh tokens); no routes                       |
| `prisma/`                                | `schema.prisma`, `models/` (a file per model), `migrations/`                        |
| `tests/`                                 | tests: `e2e/`, `integration/`, `unit/`, helpers in `support/`                       |
| `.swcrc`, `nest-cli.json`                | the build: SWC to CommonJS in `dist`, with decorator metadata                       |
| `vitest.config.mts`                      | tests: SWC, path aliases, projects `unit`, `integration`                            |

Each model has one owner; other modules go through its service (`ai/rules/architecture/`, Data access):

| Model                      | Owner                             | Also read by                            |
| -------------------------- | --------------------------------- | --------------------------------------- |
| `user`                     | `identity/users`                  |                                         |
| `refreshToken`             | `identity/sessions`               |                                         |
| `passwordResetLink`        | `identity/password-reset`         |                                         |
| `auditEvent`               | `audit`                           |                                         |
| `workspace`                | `workspaces/workspaces`           |                                         |
| `membership`               | `workspaces/members`              | `workspaces/access`                     |
| `invite`                   | `workspaces/invites`              |                                         |
| `project`, `projectGuest`  | `tracker/projects` (and `guests`) | `tracker/projects/access`               |
| `status`                   | `tracker/statuses`                |                                         |
| `label`, `taskLabel`       | `tracker/labels`                  |                                         |
| `sprint`                   | `tracker/sprints`                 |                                         |
| `task`                     | `tracker/tasks`                   | `tasks/cascade` writes the bulk changes |
| `taskEvent`, `taskComment` | `tasks/history`, `tasks/comments` |                                         |

- Scripts: `dev` (watch), `build`, `start`, `admin:reset-link` (built, needs `ADMIN_EMAIL` and `WEB_URL`), `typecheck`, `test` (unit and e2e, no
  database), `test:watch`, `test:integration` (`DATABASE_URL` from the shell, migrated; `REDIS_URL` defaults to local).
- `dev` and `start` read `apps/api/.env` when the file exists; a variable already set wins.
- `postinstall` runs `prisma generate` into the git-ignored `src/common/prisma/generated`; rerun it after a schema change.
