# Server admin: accounts and bans

Spec for MY-431: the admin of the server, the list of accounts, ban and unban. Builds on
`2026-12-05-refresh-sessions.md`.

## The admin

The server admin is the account whose email equals the env variable `ADMIN_EMAIL` (compared in lower case,
as emails are stored). An empty or missing `ADMIN_EMAIL` means there is no admin. A set value that is not an
email stops the start. The admin is a normal account with no flag in the data.

Every route under `/api/v1/admin` needs a valid access token and then the admin check. Whoever fails it, with
no admin configured included, gets `404` `NOT_FOUND`: the area does not announce itself. A missing or bad
token is `401` as everywhere. The admin area shows accounts only, never workspaces, tasks or documents.

## `GET /api/v1/admin/users`

Query, all optional:

| Parameter    | Rule                                        |
| ------------ | ------------------------------------------- |
| `searchTerm` | trimmed, up to 100 characters; blank = none |
| `page`       | integer from 1 to 10000, default 1          |
| `pageSize`   | integer from 1 to 100, default 20           |

`200` `{ "users": [...], "total", "page", "pageSize" }`. `searchTerm` keeps the accounts whose email or name contains it,
in any letter case (`%` and `_` are plain characters). Accounts come newest first. A page past the end is an
empty list with the real `total`. An item is `{ id, email, name, createdAt, bannedAt, banReason }`: `bannedAt`
and `banReason` are `null` for an account that is not banned. `400` `VALIDATION_FAILED` for a bad query.

## `POST /api/v1/admin/users/:id/ban`

Body `{ "reason" }`: trimmed, 1 to 500 characters. `200` `{ "user": <item> }` with `bannedAt` set to now and the
reason stored. The same transaction deletes every session of the account. An access token already issued
works until its 15 minutes pass, except where the account is read again (see below).

- Banning an account that is banned already is `200`: the reason and the time are replaced.
- `:id` is the admin's own id: `400` `CANNOT_BAN_SELF`, nothing changes.
- An unknown id: `404`. A malformed id or reason: `400` `VALIDATION_FAILED`.

## `POST /api/v1/admin/users/:id/unban`

No body. `200` `{ "user": <item> }` with `bannedAt` and `banReason` cleared. An account that is not banned is
`200` and unchanged. An unknown id is `404`. Sessions closed by the ban stay closed: the user logs in again.

## A banned account

- `POST /auth/login`: the same `401` `INVALID_CREDENTIALS` as a wrong password, answered after the password was
  checked, so it neither says that the account exists nor that it is banned.
- `POST /auth/refresh`: `401`, the cookie cleared. `GET /auth/me` and `GET /account`: `401`.
- Registering the email again is `409`, as for any account.

## New error code

`CANNOT_BAN_SELF` joins `ERROR_CODE`; it is sent with status `400`.

## Not in this change

A password reset link, an audit log of who banned whom (MY-435), deleting an account, the web screens.
