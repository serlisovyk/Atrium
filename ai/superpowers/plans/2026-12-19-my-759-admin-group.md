# The `admin` group of the API

**Goal:** MY-759. A pure move, no spec: the server admin area (`admin/users`, `admin/audit`,
`admin/jobs`) becomes one group `modules/admin/`; every route, response and the `404` for a
non-admin stay as they are.

## Layout

- `modules/admin/accounts/`: the former `identity/admin` (list, audit, ban, unban, reset link).
  Files and classes get the feature name (`accounts.*`, `AdminAccounts*`) because `AdminModule` is
  now the group.
- `modules/admin/jobs/`: the former `modules/jobs`, names unchanged.
- The group root: `admin.module.ts` (imports of the two), `index.ts`, `server-admin.guard.ts`,
  `server-admin.decorator.ts`, `admin.constants.ts` (`ADMIN_NOT_FOUND_MESSAGE`, `ADMIN_SWAGGER_TAG`,
  `NOT_ADMIN_DESCRIPTION`; a feature appends its own sentence to the shared description).
- `AppModule`: `AdminModule` instead of `JobsModule`; `IdentityModule` without the admin.
- `admin:reset-link` imports `createAdminResetUrl` from the group index.
- Tests: `tests/{unit,e2e,integration}/admin/{accounts,jobs}/`.

## Steps (commits)

1. This plan.
2. `refactor:` the move with `git mv`, the shared guard, constants and wiring; tests moved in the
   same commit.
3. `docs:` a decision record (group `admin`, linked from `api-domain-groups`),
   `ai/map/api/folders/*`, `ai/rules/architecture/api.md`,
   `ai/rules/security/invites-admin-roles.md`, `ai/rules/api.md` if a path is named.

## Verification

API typecheck, tests, eslint between commits; the full chain once, last; the API integration suite
on a throwaway Postgres and Redis; curl of every admin endpoint as admin, as a non-admin (`404`) and
with no token (`401`).
