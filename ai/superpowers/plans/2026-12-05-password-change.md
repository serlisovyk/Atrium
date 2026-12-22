# Password change and log out everywhere

**Goal:** MY-428: `POST /api/v1/account/password` and `POST /api/v1/account/logout-all`, the
contract in `packages/shared`, OpenAPI. Behavior: the spec of the same name.

**Decisions:** `own-jwt-auth`, `auth-tokens`, `auth-rate-limits`, `api-layout-after-swoosh`,
`api-tests-outside-src`, `zod-schemas-in-shared-package` stay as they are; a new record,
`access-token-session-id`, adds the `sid` claim.

## Author's decisions (final, 2026-12-05)

- A wrong current password is `400` `VALIDATION_FAILED` with
  `details: { currentPassword: WRONG_PASSWORD }`; `WRONG_PASSWORD` is a new `FIELD_ERROR_CODE`,
  translated in `apps/web` `errors.field` (`uk`, `en`).
- The password route is limited to 5 attempts per 15 minutes per address, in memory, like the other
  auth routes (`auth-rate-limits`); over the limit `429`.
- The route learns the caller's session from a `sid` claim in the access token (the author chose it,
  2026-12-05; the record `access-token-session-id`). Widening the cookie path to `/api/v1` and
  putting the routes under `/auth` were rejected there.

## Findings

- `WRONG_PASSWORD` is a `400`, not a `401`: the user is authenticated, a field is wrong. The service
  throws a `BadRequestException` with `details`; check how the error filter builds a `400` with
  `details` and cover it with a test.
- The current password is checked with `argon2.verify` against the stored hash; the new hash
  replaces it and the other sessions are deleted in one transaction, so a change never leaves old
  sessions alive on a changed password.
- The rate limit counts every request, so it caps guessing of the current password with a stolen
  access token.
- The routes live in a new `modules/account` (controller, service, dto, swagger, constants); it uses
  `UsersService` (read with the hash, set the hash) and `SessionsService` (`closeOthers`,
  `closeAll`). `CurrentUser` carries the `sessionId` too (`AuthUser`).
- The cookie is cleared by `clearRefreshCookie`, whose `Path` attribute works from any route.
- `UsersService.updatePasswordHash` and `SessionsService.closeOthers` take an optional transaction
  client, so the hash and the sessions change in one transaction owned by `AccountService`.
- The `429` OpenAPI response moves from `modules/auth` into `RateLimitDocs` of `common/throttler`,
  which both modules use.
- The e2e suite stubs Prisma, so session behavior is proved in the integration test, on PostgreSQL.

## Layout

- `packages/shared/src/auth/`: `changePasswordRequestSchema` (both fields `min(8)`, `max(128)`), its
  type; `WRONG_PASSWORD` in `errors/constants`.
- `apps/api/src/modules/account/`: module, controller, service, dto, swagger, constants.
- `apps/api/src/modules/{auth,sessions,users}`: `sid` in the token payload and `AuthUser`;
  `SessionsService` returns the `sessionId`, adds `closeOthers` and `closeAll`; `UsersService` adds
  the hash read and update.
- `apps/web/src/shared/i18n/locales/{uk,en}.ts`: the `WRONG_PASSWORD` line.
- Tests: the schema spec in `packages/shared`, `tests/e2e/account.e2e.spec.ts`,
  `tests/integration/account.integration.spec.ts`.

## Tasks

Commits on `my-428-password-change`; each one with its tests, the whole suite green.

1. **Docs.** This plan and the spec (`docs:`).
2. **Contract.** `changePasswordRequestSchema` and `WRONG_PASSWORD`, the two locale lines (`feat:`).
   Test first: the schema (bounds 7, 8, 128, 129, spaces kept, a missing field).
3. **Session id in the access token.** `sid` in the payload and `AuthUser`; `open` and `rotate`
   return the `sessionId` (`feat:`). Test first: e2e (the token of login and refresh carries the
   session id), the payload schema.
4. **The two account routes.** `closeOthers` and `closeAll` in `SessionsService`, the user queries,
   `modules/account`, `POST /account/password` (rate limited) and `POST /account/logout-all`,
   OpenAPI (`feat:`; one commit, the routes share the module). Test first: e2e (`204`, wrong current
   password, bounds, `401`, `429`, the new hash is stored, the cookie is cleared) and integration
   (the other session's refresh is `401`, the own one works, a wrong current password closes
   nothing, logout-all closes the own session too).
5. **Docs.** The record `access-token-session-id` goes with task 1; here its `Status` becomes
   `accepted`, then `ai/map.md` (trimmed to stay at its limit), `README.md`, the error code in
   `ai/rules/api.md` (`docs:`).

## Verification

The checks of `AGENTS.md` and `test:integration`. By hand, on my own server and throwaway Postgres:
two logins with cookie jars A and B; a wrong current password, bounds, no token, the sixth attempt
(`429`); a change from A, then refresh of B (`401`), of A (`200`), login with the new password and
not the old; logout-all from A, then refresh of A (`401`) and the cleared cookie.
