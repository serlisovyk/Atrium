# Workspace: delete and transfer ownership

Spec for MY-417: `DELETE /api/v1/workspaces/:slug` and `POST /api/v1/workspaces/:slug/transfer`.
Both are for the owner only and run the membership guard of `2026-12-05-workspace-by-slug.md`: a
workspace the caller is not a member of, a missing one and a malformed slug are the same `404`
`NOT_FOUND`, and a member who is not the owner is `403` `FORBIDDEN`. They lift the limit of
`2026-12-05-workspace-members.md`: the owner could neither leave nor give the workspace away.

## `DELETE /api/v1/workspaces/:slug`

Body `{ "name": "<the name of the workspace>" }`: the confirmation. It is compared with the stored
name as it is, case included.

- `204` with no body: the workspace, every membership of it and everything that hangs on it are
  gone. A former member, the owner included, gets `404` on it from then on, and it is no longer in
  their list.
- `400` `VALIDATION_FAILED` with `details` `{ "name": "INVALID" }` when the name is not the
  workspace's name; a missing or empty name is `400` too (`REQUIRED`). Nothing is deleted.
- `401`, `403`, `404` as above. The slug is free again after a delete.

## `POST /api/v1/workspaces/:slug/transfer`

Body `{ "userId": "<uuid>" }`: the new owner, a current member of this workspace.

- `200` `{ "workspace": ... }`: the workspace as the caller now sees it, with the role `admin`. The
  target is now `owner`, the caller is `admin`; both changes happen in one transaction, so a
  workspace always has exactly one owner.
- `404` `NOT_FOUND`: the user is not a member of this workspace (a member of another workspace and a
  user that does not exist included). Nothing changes.
- `400` `VALIDATION_FAILED`: `userId` is not a uuid (`INVALID`), or it is the caller's own id
  (`details` `{ "userId": "INVALID" }`): the owner cannot give the workspace to themselves.
- `401`, `403`, `404` as above. After the transfer the former owner is only an admin: a second
  transfer from them is `403`, and they may leave the workspace.

## Not in this change

Invite links, the web screens, soft delete or a grace period.
