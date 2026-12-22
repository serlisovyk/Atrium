# User Registration

Spec for MY-405: the `User` model and `POST /api/v1/auth/register`. The wider auth behavior is in
`2026-12-04-account-and-workspaces-design.md` ("Accounts and sessions"); login, tokens, cookies and
rate limits are later issues (MY-406, MY-407, MY-408).

## Endpoint

`POST /api/v1/auth/register`, public, JSON body:

| Field      | Rule                                                          |
| ---------- | ------------------------------------------------------------- |
| `email`    | trimmed, lowercased, a valid email, at most 254 characters    |
| `name`     | trimmed, 1 to 100 characters                                  |
| `password` | 8 to 128 characters, kept as sent (not trimmed), never stored |

Unknown fields are ignored; a client never sends an id or a timestamp.

## Answers

- `201` `{ "user": { "id", "email", "name" } }`: the email as stored (lowercase). No hash.
- `400` `VALIDATION_FAILED`: a missing field, a malformed body or a value that fails its rule.
  `details` maps each failed field to its message, for example
  `{ "password": "Too small: expected string to have >=8 characters" }`.
- `409` `CONFLICT`: the email is taken, in any letter case. `details` is
  `{ "email": "Email is already taken" }`. No new error code.

Both `details` use the shape of the envelope in `ai/rules/api.md`: a field name (a dotted path when
nested) and its message, so the web app shows either under the field.

## Data

A `User` has an id (UUID), a unique email (stored trimmed and lowercase), a name, a password hash
(argon2) and creation and update dates. The database unique constraint is the source of truth: two
concurrent registrations of one email give one `201` and one `409`.

## Not in this change

Login, tokens, cookies, rate limits, an email confirmation (decision `no-email-links-instead`), the
web form.
