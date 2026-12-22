# Notification preferences by type

**Behavior change (API contract).** A user can turn a notification type off. By default every type
is on; the author's decisions (2026-12-21): only the disabled types are stored, in a table of their
own.

## API

Both routes need a token (`401` without one) and read or write only the caller's own preferences:
there is no user id in the path.

| Route                                          | Body                             | Answer                                 |
| ---------------------------------------------- | -------------------------------- | -------------------------------------- |
| `GET /api/v1/account/notification-preferences` | —                                | `200` `{ items: [{ type, enabled }] }` |
| `PUT /api/v1/account/notification-preferences` | `{ items: [{ type, enabled }] }` | `200`, the same shape as `GET`         |

- `GET` lists **every** type of `NOTIFICATION_TYPE`, in the order of that constant, `enabled: true`
  unless the user turned it off. A new user sees all of them enabled.
- `PUT` replaces the whole list: the types sent with `enabled: false` are the user's disabled set
  afterwards, every other type is enabled, a type missing from the body included. Sending the same
  body twice gives the same result. The answer is what `GET` would return after it.
- `400` (the error envelope, `details` per field) for: a `type` that is not in `NOTIFICATION_TYPE`,
  a type listed twice, a non-boolean `enabled`, a missing `items`. Nothing is saved.
- Admin types (`invite_accepted`) can be turned off like the others.

## The queue

- The `notify` job drops a recipient who has the type of the job turned off, after the author is
  dropped and the access is checked. The others of the same job still get theirs.
- Only new notifications are affected: the rows that exist stay, turning a type back on creates
  nothing for the past.
- `comment_mention` is a type like the others: a user who turned off `task_status_changed` still
  gets a mention.
- A user who is deleted loses their preferences with the row.

## Not in this task

The settings screen (MY-598); reading preferences for the web beyond the two routes.
