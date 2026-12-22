# Server admin and bans

**Goal:** MY-431: the server admin set by `ADMIN_EMAIL`, an account list with search, ban and unban,
a banned account that cannot log in or refresh. Behavior: the spec of the same name.

**Decisions:** `server-admin-by-env` (set to `accepted`: the list and the ban are built; a reset
link is not). New record `ban-fields-on-user`: a ban is two fields of `User`, not a model and not a
flag.

## Choices made in this plan

- **Env.** `ADMIN_EMAIL` is optional; trimmed and lowercased, empty or unset means no admin,
  otherwise it must be an email. It reaches the code as `auth.adminEmail: string | null` through
  `getEnv`.
- **Guard.** `ServerAdminGuard` in a new `modules/admin`, applied by the `ServerAdmin()` decorator.
  It reads the email of the auth user (one query by id through `UsersService`) and compares it with
  `adminEmail`. No admin configured, a different email, a missing account: the same `404`
  `NOT_FOUND`, so the area is not revealed.
- **Banned account.** `UsersService.findPublicById` filters `bannedAt: null`, so `GET /auth/me`,
  `refresh` and `GET /account` treat a banned account like a missing one (`401`). `login` checks
  `bannedAt` after the password hash was verified: the same `INVALID_CREDENTIALS` and the same time
  as a wrong password.
- **Ban.** One transaction: set `bannedAt` and `banReason`, then `SessionsService.closeAll` (it gets
  the optional client `closeOthers` already has). Banning again replaces the reason and the time;
  unbanning clears both. Both are idempotent `200`. A missing id is `404` (Prisma `P2025`). Banning
  oneself is `400` `CANNOT_BAN_SELF`, a new `ERROR_CODE`, checked before any write.
- **List.** `page` and `pageSize` (offset), newest account first with the id as tie-break;
  `searchTerm` matches the email or the name with a case-insensitive `contains`. The answer carries
  `total`. Limits are constants of `shared`.
- **Shared.** A topic `admin`: the limits, `adminUsersQuerySchema`, `adminUserParamsSchema`,
  `banUserRequestSchema`, `adminUserSchema`, the list and single responses. The public `User` is not
  changed: the ban fields reach only the admin.

## Layout

- `packages/shared/src/admin/` (`constants`, `schemas`, `types`), `CANNOT_BAN_SELF` in
  `errors/constants`.
- `apps/api/prisma/models/user.prisma`, one migration (`banned_at`, `ban_reason`).
- `apps/api/src/common/config/env.schema.ts`, `apps/api/.env.sample`.
- `apps/api/src/modules/admin/`: controller, service, guard, decorator, DTOs, Swagger, constants; it
  imports `UsersModule` and `SessionsModule`.
- `users` (`findPublicById`, the admin queries and the ban), `auth` (`login`), `sessions`
  (`closeAll`).
- Tests: `tests/unit/validate-env.spec.ts`, `tests/e2e/auth.e2e.spec.ts` (banned account),
  `tests/e2e/admin.e2e.spec.ts` (guard, list, ban, unban on a stubbed database),
  `tests/integration/admin.integration.spec.ts` (search, paging, ban closes the sessions, unban logs
  in again, the admin sees no workspace data).

## Tasks

Commits on `my-431-server-admin`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract.** The `admin` schemas and `CANNOT_BAN_SELF` (`feat:`). Test first: the schema specs.
3. **Banned account.** The migration, `login`, `refresh` and `me` refuse a banned account (`feat:`).
   Test first: the auth e2e cases and an integration test on the database.
4. **Admin guard and list.** `ADMIN_EMAIL`, the guard, `GET /admin/users` (`feat:`). Test first:
   env, guard and list e2e, integration search and paging.
5. **Ban and unban.** The two routes, sessions closed (`feat:`). Test first: e2e and integration.
6. **Docs.** The decision records and their index, `ai/rules/security.md`, `ai/rules/api.md`,
   `ai/map.md`, `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand on port 3431, Postgres `atrium-pg-my-431`,
with `ADMIN_EMAIL` set inline: an admin and two users; the list with and without `searchTerm` and
paging; ban as the admin, as another user and without `ADMIN_EMAIL`; ban oneself, an unknown id, a
bad id and an empty reason; the banned user's login, refresh with the old cookie and `me`; unban and
login again.
