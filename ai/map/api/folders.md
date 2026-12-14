# Map: API, folders

What each folder and file of `apps/api` holds. A module row names its routes and its guard.

| Folder / file                               | Holds                                                                                              |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `src/main.ts`                               | the entry: the app, `setupApp`, `setupSocketAdapter`, the port                                     |
| `src/app.module.ts`                         | the root module: `ConfigModule`, the three groups, the cross-cutting modules                       |
| `src/modules/<group>/`                      | `identity`, `workspaces`, `tracker`: a folder per feature and `<group>.module.ts`                  |
| `src/common/config/`                        | `ConfigModule`, `validateEnv`, env schema, `AppEnv`, `getEnv`                                      |
| `src/common/errors/`                        | `AllExceptionsFilter`, status-to-code map, `ErrorResponseDto`                                      |
| `src/common/jwt/`                           | `JwtModule` of the access token: secret, `ACCESS_TOKEN_TTL`                                        |
| `src/common/throttler/`                     | `ThrottlerModule` (in-memory), `RateLimit`, `RateLimitDocs`: the request limit                     |
| `src/common/failure-limiter/`               | `FailureLimiterModule`, `FailureLimiter`, `TooManyFailuresException`: failed logins                |
| `src/common/prisma/`                        | `PrismaService` (`db`, `runTransaction`), `PrismaModule`, `isUniqueConstraintError`                |
| `src/common/redis/`                         | `RedisService` (ioredis, lazy, `isUp`), `RedisModule`, `RedisIoAdapter`                            |
| `src/common/request-context/`               | the `X-Tab-Id` of a request in an `AsyncLocalStorage`: `getTabId`                                  |
| `src/shared/`                               | `setup/` (app, security headers, Swagger, socket adapter), `constants/`, `utils/`                  |
| `src/modules/system/`                       | `GET /api/v1`, `/health` (database, Redis): controller, service                                    |
| `src/modules/identity/auth/`                | register, login, refresh, logout, `me`; `AuthGuard`, `@Public`                                     |
| `src/modules/identity/account/`             | `GET`, `PATCH` account, `POST` `password`, `logout-all`                                            |
| `src/modules/identity/admin/`               | `/admin`: `@ServerAdmin()` guard, users, ban, unban, audit                                         |
| `src/scripts/`                              | `admin-reset-link.ts`: the console reset link of the admin                                         |
| `src/modules/audit/`                        | `AuditService`, `AuditEventsRepository`; `audit.sql.ts` builds the raw filters                     |
| `src/modules/workspaces/access/`            | `WorkspaceAccessService` (leaf, global) and its repository, `@WorkspaceMember`, `CurrentWorkspace` |
| `src/modules/workspaces/workspaces/`        | CRUD, `transfer`, `audit`; `WorkspacesRepository`                                                  |
| `src/modules/workspaces/members/`           | members of a workspace: list, change a role, remove, leave; `MembershipsRepository`                |
| `src/modules/workspaces/invites/`           | invite links: create, list, revoke, preview, join; hash only; `InvitesRepository`                  |
| `src/modules/tracker/projects/`             | projects: CRUD, archive, default or copied statuses                                                |
| `src/modules/tracker/projects/access/`      | `ProjectAccessService`: `findVisible`, `findVisibleToEditor`, `findForWrite`, `canSee`; a leaf     |
| `src/modules/tracker/projects/analytics/`   | analytics summary and workload by person: `ProjectAnalyticsModule`, owner services only            |
| `src/modules/tracker/projects/time-report/` | time report by sprint and by period: `TimeReportModule`, owner services only                       |
| `src/modules/tracker/projects/guests/`      | guests of a project: list, add, remove; part of `ProjectsModule`                                   |
| `src/modules/tracker/statuses/`             | statuses of a project: list, add, edit, move, delete                                               |
| `src/modules/tracker/labels/`               | labels of a project: list, add, edit, delete                                                       |
| `src/modules/tracker/task-templates/`       | task templates of a project: CRUD, a task made from one (through `TasksService`)                   |
| `src/modules/tracker/sprints/`              | sprints of a project: CRUD, start, complete                                                        |
| `src/modules/tracker/sprints/charts/`       | velocity and burndown of sprints, read from the task history: `SprintChartsModule`                 |
| `src/modules/tracker/tasks/`                | tasks: `TasksService`, `TasksMoveService` write; `TasksReadService` reads                          |
| `src/modules/tracker/tasks/{board,my}/`     | the board of a project, my tasks of a workspace: controllers, services of `TasksModule`            |
| `src/modules/tracker/tasks/comments/`       | comments of a task: list, add, change, delete                                                      |
| `src/modules/tracker/time-entries/`         | `TimeEntriesService`: entries and sums, no routes; `TasksModule`, `TaskTimersModule` import it     |
| `src/modules/tracker/tasks/time-entries/`   | time entries of a task: list, add, change, delete one's own                                        |
| `src/modules/tracker/task-timers/`          | `TaskTimersService`: the timer, its stop into an entry, no routes; many import it                  |
| `src/modules/tracker/tasks/timer/`          | the timer routes: start on a task, `GET /timer`, `POST /timer/stop`                                |
| `src/modules/tracker/tasks/link{s,ing}/`    | `links/`: `TaskLinksService`, `task_links`, a leaf; `linking/`: routes, rules                      |
| `src/modules/tracker/tasks/feed/`           | the feed of a task: events and comments merged by time, a cursor                                   |
| `src/modules/tracker/tasks/history/`        | `TaskHistoryService`: events, a feed page, completions, cycle (`*.sql.ts`)                         |
| `src/modules/tracker/tasks/cascade/`        | `TaskCascadeService`: the task writes a status or a member change causes; a leaf                   |
| `src/modules/realtime/`                     | Socket.IO gateway, `RealtimeService`: events, revoke, presence                                     |
| `src/modules/identity/password-reset/`      | reset links and their repository: public check and reset; the admin makes the link                 |
| `src/modules/identity/{users,sessions}/`    | `UsersService`, `SessionsService`; a repository each (`*.repository.ts`); no routes                |
| `prisma/`                                   | `schema.prisma`, `models/` (a file per model), `migrations/`                                       |
| `tests/`                                    | tests: `e2e/`, `integration/`, `unit/`, helpers in `support/`                                      |
| `.swcrc`, `nest-cli.json`                   | the build: SWC to CommonJS in `dist`, with decorator metadata                                      |
| `vitest.config.mts`                         | tests: SWC, path aliases, projects `unit`, `integration`                                           |

- Scripts: `dev` (watch), `build`, `start`, `admin:reset-link` (built, needs `ADMIN_EMAIL` and `WEB_URL`), `typecheck`, `test` (unit and e2e, no
  database), `test:watch`, `test:integration` (`DATABASE_URL` from the shell, migrated; `REDIS_URL` defaults to local).
- `dev` and `start` read `apps/api/.env` when the file exists; a variable already set wins.
- `postinstall` runs `prisma generate` into the git-ignored `src/common/prisma/generated`; rerun it after a schema change.
