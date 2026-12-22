# Search and filters of the audit logs

Spec for MY-671: both audit logs take the same optional filters. The screen is a later task
(MY-672).

## Requests

- `GET /api/v1/workspaces/:slug/audit` (owner and admin): the events of that workspace.
- `GET /api/v1/admin/audit` (server admin): the events that have no workspace.

Both keep `page` and `pageSize` and add, all optional and combined with AND:

- `q`: text, trimmed, 1 to 100 characters. An event matches when the text is a part, in any letter
  case, of the name or the email of its actor or its target, or of its `details` (the JSON as text:
  values and keys, so a quote or a backslash is searched in its JSON-escaped form). `%` and `_` in
  the text are plain characters. The `reason` of a ban is not searched.
- `type`: one or more event types separated by a comma (`type=project_deleted,project_archived`), at
  most 50. An event has one of the listed types. A type that does not exist is `400`.
- `actorId`: a uuid; the events done by that account. Not a uuid is `400`.
- `from`, `to`: days `YYYY-MM-DD` in UTC, both included: `from` is `00:00:00.000Z` of that day, `to`
  ends with the last millisecond of its day. Not a real date is `400`; `from` after `to` is `400` on
  `to`.

An empty value (`?q=`, `?type=`) is `400` like an empty `search` of the task list.

## Response

The same `{ events, total, page, pageSize }`, newest first. `total` counts the events that pass the
filters, and `page` is read after them: a page past the end is an empty list with the real total. No
filter: the answer is as before.

## Errors and isolation

- `400` `VALIDATION_FAILED` with `details` mapping each wrong field to its code (`from` after `to`:
  `to`, `MISMATCH`).
- `401`, and `404` for a stranger, a guest, a member who is not owner or admin and a workspace that
  is not the caller's (the workspace log); `404` for anyone but the server admin (the admin log):
  all as before.
- A filter only narrows what the route already lists: the workspace log never finds an event of
  another workspace or of none, and the admin log never finds a workspace event, whatever the text,
  the type or the actor.
