# Audit log: account events

Spec for MY-435: an append-only log of what happens to accounts, and the server admin's page of it.
Builds on `2026-12-05-server-admin.md`, `2026-12-05-password-change.md` and
`2026-12-05-password-reset-links.md`; the intent is the "Audit log" section of
`2026-12-04-account-and-workspaces-design.md`.

## The record

An event says who did what to which account and when. It holds `id`, `type`, `actorId`, `targetId`,
`workspaceId`, `reason` and `createdAt`. `workspaceId` is empty for the account events of this
change; the workspace events of the next issue fill it. `reason` is set only for a ban. An event
never holds a password, a hash, a token or a link: the service takes those fields and no others.

- The log is append-only. No route and no service method updates or deletes an event.
- An event keeps the ids of its actor and its target with no foreign key to the account, and its
  workspace with none to the workspace: deleting a record never deletes or changes its events.

## Event types

| Type                    | Written when                                       | Actor       | Target     | Reason |
| ----------------------- | -------------------------------------------------- | ----------- | ---------- | ------ |
| `password_changed`      | `POST /account/password` succeeded                 | the account | the same   | none   |
| `logged_out_everywhere` | `POST /account/logout-all` succeeded               | the account | the same   | none   |
| `reset_link_created`    | `POST /admin/users/:id/reset-link` made a link     | the admin   | the owner  | none   |
| `password_reset`        | `POST /password-reset/:token` changed the password | the owner   | the same   | none   |
| `account_banned`        | `POST /admin/users/:id/ban` banned the account     | the admin   | the banned | given  |
| `account_unbanned`      | `POST /admin/users/:id/unban` answered `200`       | the admin   | the user   | none   |

- The event is written in the same transaction as the change it records: both happen or neither
  does. A request that fails (`400`, `404`, a wrong current password, an unknown or used link)
  writes nothing.
- A ban again, or an unban of an account that is not banned, answers `200` as before and writes an
  event each time: the log records what the admin did.
- The reset link event does not carry the token or the link, only who made one for whom.

## `GET /api/v1/admin/audit`

Only the server admin; the guard of `/admin/users` applies: anyone else, with no admin configured
too, gets `404`; a missing token is `401`. Query, both optional:

| Parameter  | Rule                               |
| ---------- | ---------------------------------- |
| `page`     | integer from 1 to 10000, default 1 |
| `pageSize` | integer from 1 to 100, default 20  |

`200` `{ "events": [...], "total", "page", "pageSize" }`: the account events (those with no
workspace), newest first with the id as tie-break. A page past the end is an empty list with the
real `total`. An item is `{ id, type, actor, target, reason, createdAt }`: `actor` and `target` are
`{ id, email, name }` read from the account, or `null` if the account no longer exists; `reason` is
`null` unless the event is a ban. `400` `VALIDATION_FAILED` for a bad query.

## Not in this change

The workspace events and their route (the next issue), the pages of the audit log, filters by type
or account, retention, a database rule that forbids `UPDATE` and `DELETE`.
