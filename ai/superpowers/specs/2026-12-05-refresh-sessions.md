# Refresh Sessions

Spec for MY-407: the refresh token in a cookie, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`
and the sessions behind them. The wider behavior is in `2026-12-04-account-and-workspaces-design.md`
("Accounts and sessions"); the access token and login are in `2026-12-05-login-access-token.md`; why
the tokens are built this way is the decision `auth-tokens`. Bans are MY-431, rate limits MY-408,
"log out everywhere" MY-428, the web session MY-410.

## Session and refresh token

A login or a registration opens a **session**: a chain of refresh tokens that stands for one device.
Each token is 32 random bytes in base64url, shown to the client once, in the cookie; the database
keeps only its SHA-256 hash. A token lives 30 days from its issue, so a session that refreshes at
least once a month never ends by itself.

## Cookie

Login, registration and refresh set the cookie, logout and a failed refresh clear it:

| Attribute  | Value                                |
| ---------- | ------------------------------------ |
| name       | `atrium_refresh`                     |
| `HttpOnly` | always                               |
| `SameSite` | `Strict`                             |
| `Path`     | `/api/v1/auth`                       |
| `Max-Age`  | 30 days, in seconds                  |
| `Secure`   | only when `NODE_ENV` is `production` |

## Endpoints

`POST /api/v1/auth/register` and `POST /api/v1/auth/login`: as before, and they set the cookie.
Registration now answers `201` `{ "accessToken", "user" }`, the same body as login (`200`) and refresh.

`POST /api/v1/auth/refresh`, public (it authenticates by the cookie, not by an access token), no body:

- `200` `{ "accessToken", "user" }` and a new cookie: the presented token is rotated and a successor is
  issued in the same session.
- `401` `UNAUTHORIZED` and the cookie cleared: no cookie, an unknown token (a deleted user's tokens
  are gone with the user), an expired token, or a replay of a rotated token after the window below.

`POST /api/v1/auth/logout`, public, no body:

- `204` always, with the cookie cleared. If the cookie holds a known token, every token of its
  session is deleted, whether the token was already rotated or not. No cookie or an unknown token is
  not an error.

## Rotation and reuse

- A token is **rotated** once: it is marked with the rotation time and a successor is created in
  the same transaction. Of two refreshes of the same token that run at the same moment, one rotates
  it and the other sees it already rotated.
- **Replay within 10 seconds** of the rotation (two tabs, a lost response): not theft. The session is
  kept and the replay gets another successor, with a new access token and a new cookie. The first
  successor stays valid until it is used, expires or the session is closed.
- **Replay after 10 seconds**: the token was probably stolen. Every refresh token of the user is
  deleted, every session on every device, and the answer is `401`.
- A refresh of a deleted user finds nothing and is `401`. The access tokens already issued live out
  their 15 minutes: the guard does not read the database.

## Errors

No new code: every failure of refresh is `401` `UNAUTHORIZED` with the same message, so the answer
does not say whether the token was unknown, expired or replayed.

## Data

`RefreshToken`, table `refresh_tokens`: `id`, `userId` (deleted with the user), `sessionId` (shared by
the chain), `tokenHash` (unique), `expiresAt`, `rotatedAt` (empty until rotated), `createdAt`; indexes
on `userId` and `sessionId`. Expired rows are not cleaned up in this change.

## Not in this change

Rate limiting, banned accounts, "log out everywhere", cleaning up expired rows, the web session.
