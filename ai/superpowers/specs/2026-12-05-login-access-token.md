# Login and Access Token

Spec for MY-406: `POST /api/v1/auth/login`, the access token, the auth guard and
`GET /api/v1/auth/me`. The wider auth behavior is in `2026-12-04-account-and-workspaces-design.md`
("Accounts and sessions"); the refresh token, the cookie and logout are MY-407, bans are MY-431,
rate limits a later issue.

## Access token

A signed JWT (HS256) with `sub` set to the user id, valid for 15 minutes. The secret is the env
variable `JWT_ACCESS_SECRET`, at least 32 characters; the API does not start without it. The web
app keeps the token in memory and sends it as `Authorization: Bearer <token>`. `common/jwt` wraps
the JWT library (its secret, lifetime and algorithm); `modules/auth` only signs tokens with it.

## Guard

The guard lives in `modules/auth` and is global: every route needs a valid access token unless it
is marked `@Public()`; `@CurrentUser()` reads the caller. The public routes are `GET /api/v1`, `GET /api/v1/health`, `POST /api/v1/auth/register` and
`POST /api/v1/auth/login`.

A missing header, another scheme than `Bearer`, a malformed, expired or wrongly signed token and a
token without a user id are all `401` `UNAUTHORIZED` with the same message: the answer does not say
which one it was. The guard checks the token only; it does not read the database.

## Endpoints

`POST /api/v1/auth/login`, public, JSON body:

| Field      | Rule                                                                     |
| ---------- | ------------------------------------------------------------------------ |
| `email`    | trimmed, lowercased, a valid email, at most 254 characters (as register) |
| `password` | 1 to 128 characters, kept as sent; no minimum length beyond non-empty    |

- `200` `{ "accessToken", "user": { "id", "email", "name" } }`.
- `400` `VALIDATION_FAILED`: a missing field, a malformed body or a value that fails its rule;
  `details` names each failed field.
- `401` `INVALID_CREDENTIALS`: an unknown email and a wrong password give the same status and the
  same body. For an unknown email a dummy argon2 hash is verified, so the response time does not
  tell whether the account exists.

`GET /api/v1/auth/me`, behind the guard:

- `200` `{ "user": { "id", "email", "name" } }`, read from the database by the id of the token.
- `401` `UNAUTHORIZED`: no or a bad token, or a user that no longer exists.

## Errors

`INVALID_CREDENTIALS` is a new code of `ERROR_CODE`. It shares the status `401` with
`UNAUTHORIZED`, so an exception can name its own code, and the filter uses it before the code of the
status.

## Not in this change

The refresh token and its cookie, logout, banned accounts, rate limiting, the web screens.
