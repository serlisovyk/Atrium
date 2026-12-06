# Repo map

Navigation only: where things live; how it works is in the code, why in `ai/decisions/`. A _planned_
part does not exist yet: the task that builds it replaces the mark with what was built.

## Repo

- `package.json` — root scripts (`pnpm -r` for `dev`, `build`, `typecheck`, `test`, `test:coverage`; `test:e2e`, `lint`, `format`, `db:up`).
- `pnpm-workspace.yaml` — the workspace, the `catalog` (one version per dependency), `allowBuilds` (only `argon2`).
- `tsconfig.base.json` — the strict flags, bundler resolution; packages extend it.
- `eslint.config.js` — flat config: `typescript-eslint` strict and stylistic, React rules for web and ui, Prettier.
- `stylelint.config.js`, `.prettierrc`, `.prettierignore` — Stylelint (standard, camelCase CSS Module classes) and Prettier.
- `.husky/pre-commit`, `.lintstagedrc.json` — the pre-commit hook.
- `README.md` — for people: features, stack, env, scripts, endpoints.
- `AGENTS.md` — the entry point for agents; `CLAUDE.md` points to it.
- `ai/` — agent docs: this map, `workflow.md`, `rules/`, `skills/`, `decisions/`, `prompts/`,
  `linear-task-template.md`, and the archive `superpowers/` (`plans/`, `specs/`).
- `.claude/worktrees/` (a worktree each), `.superpowers/` (agent scratch): git-ignored.
- `docker-compose.dev.yml` — the dev PostgreSQL 16 (`db:up`, `db:down`).
- `.github/workflows/ci.yml` — CI on every push: `check`, `integration`.

## Packages

| Package                            | Name             | Holds                                             |
| ---------------------------------- | ---------------- | ------------------------------------------------- |
| `packages/shared`                  | `@atrium/shared` | zod schemas, their types, constants: the contract |
| `apps/api`                         | `@atrium/api`    | the NestJS REST API on PostgreSQL through Prisma  |
| `apps/web`                         | `@atrium/web`    | the Vite + React SPA                              |
| `packages/ui`                      | `@atrium/ui`     | own components with CSS Modules, tokens, themes   |
| `packages/planner` _(proposed)_    | —                | the scheduling algorithm as a pure function       |
| `apps/collab` _(planned, phase 5)_ | —                | the Hocuspocus server for collaborative documents |

## Shared package (`packages/shared`)

- `src/index.ts` — the only public entry.
- `src/<topic>/<role>/` — a folder per topic, inside it a folder per role (`constants`, `schemas`,
  `types`); the topic and each role have an `index.ts`; a file per resource, not a folder per
  schema (`schemas/error.schemas.ts`, its test beside it):
  - `errors` (`ERROR_CODE`, `FIELD_ERROR_CODE`, `toFieldErrorCode`, the envelope schemas) and `health`.
  - `auth` (register, login, me, change password), `users` (`userSchema`, `emailSchema`, languages, themes), `account`, `admin`, `workspaces` (role matrix), `invites`, `password-reset`, `slugs` (format, `toSlug`).
- `tsconfig.json` `paths` — `@/*` is the alias of the package for its own `src`, read by the build
  and the tests; each app repeats it to typecheck the source.
- `vite.config.ts` — the library build: one ESM file `dist/index.js`.
- `package.json` `exports` — types come from `src/index.ts`, the running code from `dist/index.js`:
  an app typechecks without a build, but runs and tests against the built file, so `pnpm build` goes
  before `pnpm test`.

## UI package (`packages/ui`)

- `src/components/<name>/`: `button`, `badge`, `visually-hidden`, `empty-state`, `load-error`, `spinner`,
  `menu` (Popover API, Floating UI), `text-field`, `password-field`, `select-field`, `dialog` (native `<dialog>`), `confirm-dialog`, `avatar`, `toast`; icons: `lucide-react`.
- `src/constants/` (`ICON_STROKE_WIDTH`), `types/` props, `utils/` (`wrap-index`, `place-popover`), `styles/` tokens; `vitest.setup.ts` at the root.
- Entries: `.`, `./styles.css`, `./testing`; `dist/` is the build. No i18n, router, query or `@atrium/shared`; `@ui/*` is its `src`.

## API (`apps/api`)

| Folder / file                   | Holds                                                                     |
| ------------------------------- | ------------------------------------------------------------------------- |
| `src/main.ts`                   | the entry: the app, `setupApp`, the port from `getEnv`                    |
| `src/app.module.ts`             | the root module: the list of modules, `ConfigModule` first                |
| `src/common/config/`            | `ConfigModule`, `validateEnv`, the flat env schema, `AppEnv`, `getEnv`    |
| `src/common/errors/`            | `AllExceptionsFilter`, the status-to-code map, `ErrorResponseDto`         |
| `src/common/jwt/`               | `JwtModule` of the access token: secret from `getEnv`, `ACCESS_TOKEN_TTL` |
| `src/common/throttler/`         | `ThrottlerModule` (in-memory), the `RateLimit` decorator, `RateLimitDocs` |
| `src/common/prisma/`            | `PrismaService`, global `PrismaModule`, `isUniqueConstraintError`         |
| `src/shared/`                   | `setup/` (`setupApp`, `setupSwagger`), `constants/`, `utils/` (tokens)    |
| `src/modules/system/`           | `GET /api/v1` and `/health`: controller, service, DTOs, Swagger           |
| `src/modules/auth/`             | register, login, refresh, logout, `me`; global `AuthGuard`, `@Public`     |
| `src/modules/account/`          | `GET`, `PATCH` account, `POST` `password`, `logout-all`: the caller       |
| `src/modules/admin/`            | `/admin/users`: `@ServerAdmin()` (the guard), list, ban, unban            |
| `src/modules/workspaces/`       | workspace routes, `@WorkspaceMember(...roles)` guard, `CurrentWorkspace`  |
| `src/modules/members/`          | members of a workspace: list, change a role, remove, leave                |
| `src/modules/invites/`          | invite links: create, list, revoke, preview, join by token; hash only     |
| `src/modules/password-reset/`   | reset links: the public check and reset; the admin route makes the link   |
| `src/modules/{users,sessions}/` | `UsersService` (queries), `SessionsService` (refresh tokens); no routes   |
| `prisma/`                       | `schema.prisma`, `models/` (a file per model), `migrations/`              |
| `tests/`                        | all tests: `e2e/`, `integration/`, `unit/`, helpers in `support/`         |
| `.swcrc`, `nest-cli.json`       | the build: SWC to CommonJS in `dist`, with decorator metadata             |
| `vitest.config.mts`             | tests: SWC, aliases from `tsconfig.json`, projects `unit`, `integration`  |

- Scripts: `dev` (watch), `build`, `start`, `typecheck`, `test` (unit and e2e, no
  database), `test:watch`, `test:integration` (`DATABASE_URL` from the shell, migrated).
- `dev` and `start` read `apps/api/.env` when the file exists; a variable already set wins.
- `postinstall` runs `prisma generate` into the git-ignored `src/common/prisma/generated`; rerun it after a schema change.

## Web app (`apps/web`)

| Folder / file                     | Holds                                                              |
| --------------------------------- | ------------------------------------------------------------------ |
| `src/main.tsx`                    | the entry: mounts the app, imports `app/styles.css`                |
| `src/app/`                        | `App`, `providers/`, `router.ts`, `routes/`, `types/`              |
| `src/app/layout/`                 | `components/` (`BaseLayout`, `Header`, `Sidebar`, ...), `hooks/`   |
| `src/pages/`                      | the pages the routes render, `types/` their props                  |
| `src/features/<name>/`            | a feature: an index, role folders, `testing/` (its specs' stubs)   |
| `src/shared/forms/`               | `Form`: a schema and a field array; `components/`, its hook, utils |
| `src/shared/api/`                 | `API` (axios), `BaseService`, `401` refresh, `parseApiError`       |
| `src/shared/session/`             | `useAuthStore` (the token), `useAccessToken`                       |
| `src/shared/config/`              | `ROUTES`, `API_ROUTES` (API paths), `API_QUERY_KEYS`               |
| `src/shared/constants/`, `utils/` | `APP_NAME`, `MODULES`; `storage` (`LocalStorage`, zod)             |
| `src/shared/i18n/`                | i18next in `uk` and `en`, the locales, `utils/`                    |
| `src/shared/testing/`             | generic test helpers: rendering, a `fetch` stub                    |
| `vite.config.ts`                  | router plugin, React Compiler, dev proxy; `vitest.config.ts`       |
| `e2e/`                            | Playwright: the config (starts both servers), the scenarios        |

- Routes: `_shell` (a session): `/`, `w/$slug` (a workspace: overview, `members`, `settings`), `$`; `_plain` (a session, no sidebar): `/account`; `_auth` (guests): `/login`, `/register`, `/reset/$token`; `_open` (any): `/invite/$token`; `route-tree.gen.ts` committed.
- Scripts: `dev` (port 5173, proxies `/api` to `API_URL`), `build`, `typecheck`, `test`, `test:watch`, `test:e2e`.

## Endpoints

| Endpoint                           | Answers                                                           |
| ---------------------------------- | ----------------------------------------------------------------- |
| `GET /api/v1`, `/health`           | `200` a welcome message, `{ status, timestamp }`; `503` DB down   |
| `POST /api/v1/auth/register`       | `201` `{ accessToken, user }` and the cookie; `409`; `400`; `429` |
| `POST /api/v1/auth/login`          | `200` `{ accessToken, user }` and the cookie; `401`; `400`; `429` |
| `POST /api/v1/auth/refresh`        | `200` `{ accessToken, user }`, a rotated cookie; `401`; `429`     |
| `POST /api/v1/auth/logout`         | `204`, the session closed and the cookie cleared                  |
| `GET /api/v1/auth/me`              | `200` `{ user }` for a Bearer token; `401` without a valid one    |
| `/api/v1/account`                  | `GET`, `PATCH`; `POST` `password`, `logout-all`; `400`, `429`     |
| `/api/v1/admin/users`              | `GET` list; `POST` `:id/{ban,unban,reset-link}`; `404` not admin  |
| `/api/v1/workspaces`               | `POST` `201` `{ workspace }`, `409`, `400`; `GET` `200` the list  |
| `/api/v1/workspaces/:slug`         | `GET`; `PATCH` owner, admin; `DELETE` owner; `403`, `404`, `409`  |
| `/workspaces/:slug/transfer`       | `POST` `200` `{ workspace }`, owner only; `400`, `403`, `404`     |
| `/api/v1/workspaces/:slug/members` | `GET`; `PATCH`, `DELETE` `:userId`, `me`; `403`, `404`, `409`     |
| `/invites/:token`, `/accept`       | `GET` public, `POST` signed in; `404` invalid link, `429`         |
| `/api/v1/workspaces/:slug/invites` | `POST` `{ invite, token }`; `GET`; `DELETE` `:id`; `403`          |
| `/api/v1/password-reset/:token`    | `GET`, `POST` `204`; `404` for any invalid link; `400`; `429`     |
| `GET /docs`                        | Swagger UI; the OpenAPI document itself is at `/openapi.json`     |

## Path aliases

Declared in each app's `tsconfig.json` (`paths`); Vite and Vitest read them from there,
the API build repeats them in `.swcrc`. Rules in `ai/rules/style.md`.

| App        | Aliases                                                             |
| ---------- | ------------------------------------------------------------------- |
| `apps/api` | `@common/*`, `@modules/*`, `@shared/*`; `@app/module` for the tests |
| `apps/web` | `@app/*`, `@pages/*`, `@features/*`, `@shared/*`, `@ui/*`           |

## Environment

Every key is in `apps/api/.env.sample` with a description as its value; `.env*` is git-ignored.
Variables: `NODE_ENV` (default `development`), `PORT` (default `3000`), `DATABASE_URL`,
`JWT_ACCESS_SECRET` (32+ characters), `ADMIN_EMAIL` (empty: no admin); read in camelCase: `getEnv(configService, 'app.port')`.
`apps/web/.env.sample`: `API_URL` (no default: unset, the dev server proxies nothing).

## Not in this project

- A server-rendering framework, a backend-as-a-service, GraphQL or tRPC, a task runner: `ai/rules/scope.md`.
- A utility CSS framework, a UI kit, a CSS preprocessor or CSS-in-JS.
- Offline mode, a mobile app, a WYSIWYG editor, a public demo.
