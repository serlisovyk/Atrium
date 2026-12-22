# Refresh Sessions Implementation Plan

**Goal:** MY-407: a long device session on a refresh token in an `httpOnly` cookie, with rotation,
reuse detection and logout.

**Spec:** `ai/superpowers/specs/2026-12-05-refresh-sessions.md`. Decisions: `own-jwt-auth`,
`auth-tokens` (written with this plan), `zod-schemas-in-shared-package`, `api-layout-after-swoosh`,
`api-tests-outside-src`.

## Author's decisions (final)

- The cookie, CSRF protection and the 10-second window are as in the decision `auth-tokens`: the
  cookie is `atrium_refresh`, `httpOnly`, `SameSite=Strict`, path `/api/v1/auth`, 30 days, `Secure`
  only in production; `SameSite=Strict` alone against CSRF; a replay inside the window gets another
  successor in the same session.
- Refresh answers `200` `{ accessToken, user }`, the same body as login, because the web app
  restores the session on start; registration answers it too.

## Findings

- The service must not know HTTP (`ai/rules/architecture.md`): it returns plain data with the
  refresh token, and the controller sets the cookie through `@Res({ passthrough: true })` and a
  small helper.
- A theft answer deletes rows and then throws `401`; thrown inside the transaction the deletion
  would roll back, so the transaction only decides and the deletion and the throw come after it.
- Of two concurrent refreshes of one token, the conditional `updateMany` (`rotatedAt` still empty)
  lets one win; the other sees it already rotated, a replay inside the window.
- Only a `401` of refresh clears the cookie: the controller catches `UnauthorizedException`, clears
  it and rethrows, so a `500` does not log the user out.
- `cookie-parser` is registered in `setupApp`, which the e2e and integration tests call too.
- The window is tested without sleeping: the integration test sets `rotatedAt` back in the database.

## Tasks

Commits on `my-407-refresh-sessions`; each `feat:` test first and committed with its code.

1. **Docs.** This plan, the spec and the decision `auth-tokens`, with their index lines (`docs:`).
2. **`cookie-parser`** and the types of it and of Express (`build:`).
3. **One auth response.** `authResponseSchema` `{ accessToken, user }` in `packages/shared` replaces
   `loginResponseSchema` and `registerResponseSchema`; registration answers it and signs an access
   token. Tests: the schema, e2e of registration.
4. **Open a session.** The `RefreshToken` model and its migration; `SessionService.open`; the token
   helpers (random, SHA-256) in `auth.utils`; the cookie helpers (`auth.cookie`);
   `app.isProduction`, derived in the env transform, tells the controller to set `Secure`; login and
   registration set the cookie; `cookie-parser` in `setupApp`. Tests: unit (the token and its hash),
   e2e (the cookie attributes, `Secure` only in production, only the hash stored), integration (a
   row per login, a new session per login).
5. **Refresh.** `SessionService.rotate`, `AuthService.refresh`, `POST /auth/refresh`, its Swagger.
   Tests: e2e (rotation, replay in and after the window, expired, unknown, no cookie, garbage),
   integration (the same on PostgreSQL, a replay after the window deletes the sessions of other
   devices too, two concurrent refreshes both succeed).
6. **Logout.** `SessionService.close`, `POST /auth/logout`, its Swagger. Tests: e2e and integration
   (the session is gone, refresh after logout is `401`, `204` without a cookie).
7. **Docs.** `README.md`, `ai/map.md` (trimmed to stay at its limit), the `Status` of `own-jwt-auth`
   and its index line, `ai/rules/security.md`; `ai/rules/style.md` and `ai/rules/architecture.md`
   with the author's review rules.

## Verification

The checks of `AGENTS.md`, the integration tests on a throwaway PostgreSQL, and a curl run with a
cookie jar: register, login, refresh, a replay at once (`200`), a replay after 11 seconds (`401` and
the current cookie dead too), logout (`204`), refresh after logout, logout and refresh without a
cookie, refresh with a garbage cookie, `/auth/me` with the new access token, and no token in the API
log.
