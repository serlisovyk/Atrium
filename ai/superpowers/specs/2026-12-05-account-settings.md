# Account Settings

Spec for MY-427: the name, the language and the theme of the account, read and changed by their
owner. The wider behavior is in `2026-12-04-account-and-workspaces-design.md` ("Account page"); the
password routes of the same area are in `2026-12-05-password-change.md`. The account screens are
MY-430.

## The user fields

`User` gains two fields, both with a default, so an existing account and a new registration need no
extra input:

| Field      | Values                    | Default  |
| ---------- | ------------------------- | -------- |
| `language` | `uk`, `en`                | `uk`     |
| `theme`    | `system`, `light`, `dark` | `system` |

The values and the defaults are the ones the web app already uses before login.

The public user, as `register`, `login`, `refresh` and `GET /api/v1/auth/me` answer it, is now
`{ id, email, name, language, theme }`.

## `GET /api/v1/account`

Behind the guard. `200` `{ user }`, the public user of the token's owner. `401` `UNAUTHORIZED`: no
or a bad access token, or its user no longer exists. There is no id in the path: only the caller's
own data can be read.

## `PATCH /api/v1/account`

Behind the guard, JSON body, a partial update: any subset of the fields, a missing one stays as it
is.

| Field      | Rule                                                    |
| ---------- | ------------------------------------------------------- |
| `name`     | trimmed, 1 to 100 characters (the rule of registration) |
| `language` | `uk` or `en`                                            |
| `theme`    | `system`, `light` or `dark`                             |

- `200` `{ user }` with the stored values.
- `400` `VALIDATION_FAILED`: a value out of its rule (an empty or blank name `REQUIRED`, a name over
  100 characters `TOO_LONG`, a language or a theme outside the list `INVALID`; `details` maps the
  field to the code), or a body with none of the three fields: then `details` is absent. Nothing
  changes.
- `401` `UNAUTHORIZED`: as for `GET`.

Other fields (`email`, `id`, a password hash) are ignored: the email is not changeable here. The
route changes the caller's row only; it is not rate limited.

## Not in this change

The account screens and applying the saved language and theme in the web app (MY-430), the language
and theme chosen at registration, changing the email, an avatar.
