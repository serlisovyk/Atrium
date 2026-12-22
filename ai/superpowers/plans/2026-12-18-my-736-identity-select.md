# Identity reads through `select`: no `passwordHash` where it is not needed

**Goal:** MY-736. `users.repository.ts` and `refresh-tokens.repository.ts` read whole rows
(`findByEmail`, `findById`, `findByHash`). After this change every read lists its fields, and
`passwordHash` leaves the database only on login and on a password change. No API behavior changes,
so there is no spec. Rules: `ai/rules/database.md` (Queries), `ai/rules/architecture/api-modules.md`
(The `select`). No decision record is touched.

## Callers today

| Caller                                       | Uses of the row                                              |
| -------------------------------------------- | ------------------------------------------------------------ |
| `AuthService.login` (`findByEmail`)          | `passwordHash`, `bannedAt`, `id`, `name` and the preferences |
| `AccountService.changePassword` (`findById`) | `passwordHash` only (and that the user exists)               |
| `PasswordResetService` (`findById`)          | that the user exists                                         |
| `AdminService.createResetLink` (`findById`)  | `email` (server-admin check)                                 |
| `AdminService.createConsoleResetLink`        | `id` of the admin found by email                             |
| `SessionsService.rotate` / `close`           | `userId`, `sessionId`, `expiresAt`, `rotatedAt`              |

## Changes

- `users.constants.ts`: `USER_CREDENTIALS_SELECT` = `PUBLIC_USER_SELECT` fields plus `passwordHash`
  and `bannedAt`: what `login` reads. `USER_SUMMARY_SELECT` (`id`, `email`, `name`) already exists
  and serves the admin reset link.
- `users.types.ts`: `UserCredentialsRow`, derived with `Prisma.UserGetPayload<SelectQuery<…>>`.
- `UsersRepository` / `UsersService`:
  - `findByEmail` keeps its name and returns `UserCredentialsRow` (login only).
  - `findById` is removed; its callers get what they need: `findPasswordHash(id)` (a scalar, so an
    inline `select`; `changePassword`), `exists(id)` (password reset, already there),
    `findSummaryById(id)` (admin reset link, `USER_SUMMARY_SELECT`), `findIdByEmail(email)` (console
    reset link, scalar).
  - Names of existing methods are not changed: MY-757 and MY-758 rename them.
- `sessions.constants.ts`: `REFRESH_TOKEN_ROTATION_SELECT` (`userId`, `sessionId`, `expiresAt`,
  `rotatedAt`); `sessions.types.ts`: `RefreshTokenRotationRow`; `findByHash` uses them.

## Tests (first, seen red, committed with the code)

- `users.service.spec.ts`: `findByEmail` answers the credentials row and nothing else (no
  `createdAt`, no `lastWorkspaceId`); `findPasswordHash` answers the hash, `null` for an unknown
  user; `findSummaryById` has no `passwordHash`; `findIdByEmail` answers the id.
- A `refresh-tokens.repository` spec: `findByHash` answers only the four rotation fields.
- Existing e2e suites (login, password change, reset, refresh, admin reset link) stay as they are:
  they prove the behavior does not change.

## Commits

1. `refactor: users are read through select, passwordHash only for login and password change`
2. `refactor: refresh token is read through select`
3. `docs:` only if a doc turns out wrong (the map names no method; checked at the end).

## Verification

The six checks, the integration suite on own containers (Postgres 15690, Redis 16690), a curl round
on port 3690: register, login (right and wrong password), refresh (valid, reused, expired), password
change (right and wrong current password), `auth/me`, logout, admin reset link (found, unknown).
