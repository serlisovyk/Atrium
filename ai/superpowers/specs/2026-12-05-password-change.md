# Password Change and Log Out Everywhere

Spec for MY-428: `POST /api/v1/account/password` and `POST /api/v1/account/logout-all`. The wider
behavior is in `2026-12-04-account-and-workspaces-design.md` ("Accounts and sessions"); the sessions
are in `2026-12-05-refresh-sessions.md`, the token design in the decision `auth-tokens`. The account
screens are MY-430, the audit events of these actions MY-435.

## `POST /api/v1/account/password`

Behind the guard, JSON body:

| Field             | Rule                                            |
| ----------------- | ----------------------------------------------- |
| `currentPassword` | 8 to 128 characters, kept as sent (no trimming) |
| `newPassword`     | 8 to 128 characters, kept as sent (no trimming) |

- `204`, no body: the password hash is replaced, every other session of the user is closed, the
  session of the caller stays and its cookie is left alone.
- `400` `VALIDATION_FAILED`: a missing field or a length out of bounds; `details` maps the field to
  `REQUIRED`, `TOO_SHORT` or `TOO_LONG`.
- `400` `VALIDATION_FAILED` with `details` `{ "currentPassword": "WRONG_PASSWORD" }`: the current
  password does not match. The password and the sessions stay as they were.
- `401` `UNAUTHORIZED`: no or a bad access token, or its user no longer exists.
- `429` `TOO_MANY_REQUESTS` with `Retry-After`: more than 5 requests in 15 minutes from one address,
  counted whether the password was right or not.

The new password may equal the current one. The caller's session is the one the access token was
issued for (see the plan, "Open question").

## `POST /api/v1/account/logout-all`

Behind the guard, no body.

- `204`: every session of the user is deleted, the caller's own included, and the `atrium_refresh`
  cookie is cleared. A later refresh of any of them is `401`.
- `401` `UNAUTHORIZED`: no or a bad access token.

The access tokens already issued live out their 15 minutes: the guard does not read the database.

## New error code

`WRONG_PASSWORD` joins `FIELD_ERROR_CODE`; the web app translates it under `errors.field`, in `uk` and
`en`.

## Not in this change

The account screens, audit events, a password strength rule beyond the length, the user's own list of
sessions, changing the name or the email.
