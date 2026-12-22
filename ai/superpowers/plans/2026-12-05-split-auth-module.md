# Split Auth Module Implementation Plan

**Goal:** MY-438: `modules/auth` does three jobs in 15 files; split the user data and the refresh
sessions into `modules/users` and `modules/sessions`, so auth only orchestrates the login.

**Spec:** none: observable behavior does not change (routes, statuses, codes, bodies, the cookie and
the OpenAPI document stay as they are). Decisions: `api-layout-after-swoosh`,
`api-tests-outside-src`, `auth-tokens`.

## Findings

- The user queries are `createUser` (with the `409` on a unique violation), `findUnique` by email
  (for login, with `passwordHash`) and by id (public fields); `PUBLIC_USER_SELECT` and `NewUser` go
  with them.
- The refresh sessions are `SessionService`, the token generation and hashing, the reuse window and
  their constants. `SessionService` becomes `SessionsService`, like its folder.
- `REFRESH_TOKEN_TTL_MS` serves the session expiry (`sessions`) and the cookie `maxAge` (`auth`): it
  stays with the sessions and is exported through their `index.ts`. The cookie name and path, the
  token length cap of the cookie schema and the rate limits stay in `auth`: they are HTTP.
- The `409` keeps `details: { email: EMAIL_TAKEN_MESSAGE }`; a parallel task changes it to a field
  code, and that is reconciled at the merge.
- The throws for a missing cookie or a missing user stay in `auth`, where the decision is made.
  `UsersService.findPublicById` answers `User | null`. `SessionsService.rotate` moves unchanged and
  keeps throwing `UnauthorizedException`: a service may signal a failure with an HTTP exception. Its
  message, `UNAUTHORIZED_MESSAGE`, is now used by `auth` and `sessions`, so it moves to
  `shared/constants`.
- `AuthService` injects neither `PrismaService` nor reaches a model: `UsersService` and
  `SessionsService` inject it where they query. `jwtService.signAsync({ sub })` appears once, in the
  one private function that builds `AuthResult` for login, register and refresh.
- A module uses another only through its `index.ts`: `UsersModule`, `UsersService`,
  `SessionsModule`, `SessionsService`, `REFRESH_TOKEN_TTL_MS`. `PrismaModule` is global, so `users`
  and `sessions` do not import it.
- The existing e2e and integration tests are the safety net and keep their expectations. The only
  test change is the unit test of the moved token utils: it follows them to the sessions module.

## Tasks

Commits on `my-438-split-auth-module`; the whole suite stays green at every commit.

1. **Docs.** This plan and its index line (`docs:`).
2. **Users.** `modules/users` (`UsersService`, constants, types, `index.ts`); `AuthService` calls it
   instead of `prisma.user` (`refactor:`).
3. **Sessions.** `modules/sessions` (`SessionsService`, token utils, constants, types, `index.ts`);
   `AuthService` calls it, the token utils test moves with the utils (`refactor:`).
4. **One answer.** The private function of `AuthService` that builds `AuthResult` for login,
   register and refresh; it lands inside task 3, which is the first to touch all three paths.
5. **Docs.** `ai/map.md` (trimmed to stay at its limit) and the `README.md` structure (`docs:`); the
   rules still name the right module for `Public`.

## Verification

The checks of `AGENTS.md`, the integration tests on a throwaway PostgreSQL, and a curl run on the
same database: register `201` and `409` with `details.email`, login `200` with the cookie and `401`
for a wrong password, `me` with and without a Bearer token, refresh with a rotated cookie and a
replay inside the reuse window, logout `204` and refresh after it `401`, a validation `400`. Then
`modules/auth` has no query to `prisma.user` or `prisma.refreshToken`.
