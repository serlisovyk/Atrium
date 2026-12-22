# Several server admins: `ADMIN_EMAILS`

**Goal:** MY-762. The server admin is any account whose email is in `ADMIN_EMAILS`; the list is read
in one place. Behavior: `ai/superpowers/specs/2026-12-19-my-762-admin-emails.md`.

## Author's answers (issue, 2026-12-19)

1. The list is read in one provider, `ServerAdminsService`, in `modules/identity/users` next to
   today's `isServerAdminEmail`; auth, `ServerAdminGuard` and `AdminAccountsService` use it. Not in
   `modules/admin`: identity would import admin, and admin already imports identity (a cycle).
2. The code for banning another admin is `CANNOT_BAN_SERVER_ADMIN`, beside `CANNOT_BAN_SELF` in
   `packages/shared/src/errors/constants/error-code.constants.ts`.
3. A reset link for any admin of the list stays forbidden (`CANNOT_RESET_ADMIN_LINK`); only the
   console script makes one.
4. Env rule (2026-12-18): no defaults in code, every variable explicit (`ADMIN_EMAILS=` empty means
   off).

## Design

- `common/config`: schema `ADMIN_EMAILS`: `z.string(NOT_SET_MESSAGE).trim().toLowerCase()`, a named
  transform (`toEmailList`: `''` gives `[]`, else split by `,`), then `z.array(z.email())`.
  `AuthConfig.adminEmails: string[]` replaces `adminEmail`.
- `identity/users`: `isServerAdmin(adminEmails, email)` pure function in `users.utils.ts` replaces
  `isServerAdminEmail`; `ServerAdminsService` (`server-admins.service.ts`) reads `auth.adminEmails`
  once and answers `isServerAdmin(email)`; exported by `UsersModule` and `index.ts`.
- `AuthService.me`, `ServerAdminGuard` and `AdminAccountsService` drop their own `ConfigService`
  read and ask the service.
- `AdminAccountsService.banUser`: after the self check, `findSummaryById(id)`; missing is `404`; a
  listed email is `403` `CANNOT_BAN_SERVER_ADMIN`, before the transaction. `createResetLink` uses
  the same check.
- `createConsoleResetLink(email)`: required, must be listed, else a plain error; the script passes
  `process.argv[2]` (`createAdminResetUrl(context, email)`); the email is trimmed and lower-cased.
- Tests that fed `'auth.adminEmail'` feed `'auth.adminEmails'`, and `TEST_ENV`, CI and the
  Playwright config carry `ADMIN_EMAILS`.

## Tests first

Unit: `validateEnv` (list, trim and lower-case, empty, missing, invalid item). E2E: two admins open
`/admin/users`, a third gets `404`; `me` flag per list; ban of another admin `403` with no event;
reset link for the second admin `403`; console link by email, without email, with an unlisted one.
Integration: the console link by email against Postgres.

## Docs

New decision `2026-12-19-server-admins-by-env` restates `server-admin-by-env` with the list and the
ban of an admin; the old record is deleted and the names of it dropped;
`ai/rules/security/invites-admin-roles.md`, `ai/rules/architecture/api.md`,
`ai/rules/style/general.md`, `ai/rules/testing/manual-api-check.md`, `ai/map/api/folders/`,
`apps/api/README.md`, `README.md`, `.env.sample`, the privacy text if it says "the server admin" in
the singular. The help does not describe the admin variable.

## Verified by

The API unit, e2e and integration suites, then the manual check on port 3120 with two listed emails:
both open the admin, a third gets `404`, a ban of the other admin is `403`, a bad list stops the
start, the script with a listed, no and an unlisted email.
