# API: the expiry of a socket token comes from the verification

**Goal:** MY-746. `RealtimeAuthService.authenticate` verifies the token with `verifyAccessToken` and
then decodes it a second time (`readTokenExpiry`) for `exp`. One verification should give both. No
spec: the behavior does not change (decision `sockets-end-with-the-session`: each socket ends at the
`exp` of its token with `session:ended`, `token-expired`; a token without `exp` counts as expired,
so it ends at once).

## Design

- `accessTokenPayloadSchema` reads `exp` as an optional number: the HTTP guard accepts a token
  without it as before (`verifyAsync` already checks `exp` when it is there).
- `readAccessToken(jwtService, token)` in `auth.utils.ts` does the work of `verifyAccessToken` and
  answers `{ user, expiresAt }` (milliseconds, `0` without `exp`); `verifyAccessToken` stays as its
  `user` part, so the guard and its tests do not change. Exported from the `auth` index.
- `RealtimeAuthService` calls `readAccessToken`; `readTokenExpiry` and `TokenExpiryPayload` go.

## Steps

1. Plan (this commit).
2. `refactor:` tests first, seen red: a unit test of `readAccessToken` (user and `expiresAt` from a
   token, `0` without `exp`, 401 for a wrong signature) and an integration test (a token without
   `exp` closes the socket at once with `session:ended`); then the code. The existing tests of the
   guard and of the expiry at `exp` stay unchanged and green.
3. `docs:` only if a map or rule names `readTokenExpiry`.

## Verification

`pnpm verify`; `test:integration` on a throwaway Postgres and Redis; by hand a Socket.IO client with
a short-lived token, forged, wrong-signature and no-`exp` tokens, and `GET /auth/me` with valid,
expired, missing and wrong-scheme tokens.
