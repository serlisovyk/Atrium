# Audit log: workspace events

Spec for MY-436: what a workspace writes to the audit log and who reads it. Builds on
`2026-12-06-api-audit-log.md` (the record, the page shape); the intent is the "Audit log" section of
`2026-12-04-account-and-workspaces-design.md`.

## The record

An event gains `details`, an object of strings or empty, and its `targetId` may be empty. The workspace
events have `workspaceId` set. An event never holds a password, a hash, a token or a link: `details`
holds names, slugs, roles and the id of an invite.

## Event types

The actor is the account that did it. Every row is written in the transaction of the action; a request
that fails (`400`, `403`, `404`, `409`) writes nothing.

| Type                     | Written when                                      | Target    | Details            |
| ------------------------ | ------------------------------------------------- | --------- | ------------------ |
| `workspace_created`      | `POST /workspaces` created it                     | none      | `name`, `slug`     |
| `workspace_renamed`      | `PATCH` changed the name                          | none      | `from`, `to`       |
| `workspace_slug_changed` | `PATCH` changed the slug                          | none      | `from`, `to`       |
| `workspace_deleted`      | `DELETE` removed it                               | none      | `name`, `slug`     |
| `ownership_transferred`  | `POST .../transfer` made another member the owner | new owner | none               |
| `invite_created`         | `POST .../invites` made a link                    | none      | `inviteId`, `role` |
| `invite_revoked`         | `DELETE .../invites/:id` revoked an active link   | none      | `inviteId`, `role` |
| `invite_used`            | `POST /invites/:token/accept` added the actor     | none      | `inviteId`, `role` |
| `member_role_changed`    | `PATCH .../members/:userId` changed a role        | member    | `from`, `to`       |
| `member_removed`         | `DELETE .../members/:userId` removed someone else | member    | none               |
| `member_left`            | `DELETE .../members/me`, or `:userId` of the self | the actor | none               |

- One `PATCH` that changes the name and the slug writes two events; one that changes neither, none.
- Accepting a link by someone who is already a member writes no `invite_used`.
- The invite events never carry the token or the link, only the id of the invite.
- A workspace's events outlive it: deleting the workspace writes `workspace_deleted` and keeps every
  earlier event. No route reads them afterwards.

## `GET /api/v1/workspaces/:slug/audit`

Owner and admin only. A member, a guest, someone who is not in the workspace and a slug that does not
exist all get the same `404`; a missing token is `401`. Query, both optional, as `GET /admin/audit`:
`page` an integer from 1 to 10000, default 1; `pageSize` an integer from 1 to 100, default 20.

`200` `{ "events", "total", "page", "pageSize" }`: the events of this workspace, newest first with the
id as tie-break; a page past the end is an empty list with the real `total`. An item is
`{ id, type, actor, target, reason, details, createdAt }`: `actor` and `target` are `{ id, email, name }`
or `null` (the account is gone, or the event has no account target); `reason` is `null`; `details` is
`null` or an object of strings. Events of other workspaces and the account events are never listed.
`400` `VALIDATION_FAILED` for a bad query.

`GET /admin/audit` now answers `details` too, `null` for every account event.

## Not in this change

The page of the log in the web app, filters by type or actor, a read of a deleted workspace's log,
retention, events of tasks, documents or chat.
