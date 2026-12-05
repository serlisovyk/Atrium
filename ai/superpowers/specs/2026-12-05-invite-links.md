# Invite links: create, list, revoke

Spec for MY-422: `POST`, `GET` and `DELETE` under `/api/v1/workspaces/:slug/invites`. The rules are the
"Invite links" and "Roles in this milestone" sections of `2026-12-04-account-and-workspaces-design.md`.
Builds on `2026-12-05-workspace-by-slug.md` (every route runs the membership guard: a workspace the caller
is not a member of, a missing one and a malformed slug are the same `404` `NOT_FOUND`) and on
`2026-12-05-workspace-members.md` (the role matrix). Joining by a link is a later task.

## Who may do what

Only an owner or an admin: a member or a guest gets `403` `FORBIDDEN` on every route. The roles a link may
give are the ones the caller may give to a member:

| Caller | May create and revoke a link for the role |
| ------ | ----------------------------------------- |
| owner  | `admin`, `member`, `guest`                |
| admin  | `member`, `guest`                         |

`owner` is never a role of a link (`400`). An admin who asks for `admin` gets `403` `FORBIDDEN`, and cannot
revoke a link of the role `admin` either (`403`).

## The link and the token

- The token is 32 random bytes in base64url. The database keeps only its SHA-256 hash; the token is in the
  answer of `POST` and nowhere else, so a lost link is revoked and made again.
- The API does not know the address of the web app, so it answers the token, not a URL: the web app builds
  `<its origin>/invite/<token>` (the path is in the design spec).

## `POST /api/v1/workspaces/:slug/invites`

Body `{ "role": "admin" | "member" | "guest", "expiresInDays"?: 1 | 7 | 30, "maxUses"?: 1 | null }`.
`expiresInDays` defaults to 7; `maxUses` is `1` (one use, the default) or `null` (unlimited). Any other
value, a missing role or `owner` is `400` `VALIDATION_FAILED` with `details` naming the field.

`201` `{ "invite": { "id", "role", "expiresAt", "maxUses", "usedCount", "createdAt", "createdBy": { "id",
"name" } }, "token" }`. `usedCount` starts at 0; `expiresAt` is the creation time plus the days. `403` as
above.

## `GET /api/v1/workspaces/:slug/invites`

`200` `{ "invites": [...] }`, the invites as above without the token, newest first. A link is listed while it
is active: not revoked, not expired and not used up (`usedCount` below `maxUses`). Links of another
workspace are never listed.

## `DELETE /api/v1/workspaces/:slug/invites/:id`

`204` with no body: the link is revoked (its `revokedAt` is set, the row stays) and leaves the list. `:id` that
is not a uuid is `400`. `404` `NOT_FOUND`: no such link in this workspace (another workspace's link, a
revoked, an expired or a used-up one included). `403` `FORBIDDEN` for an admin and a link of the role
`admin`. Revoking never touches a member who already joined by the link.

## Not in this change

Opening and using a link (`/invite/<token>`), the audit log, the web screens, rate limits.
