# Workspace members: list, change a role, remove, leave

Spec for MY-416: `GET`, `PATCH` and `DELETE` under `/api/v1/workspaces/:slug/members`. The role
matrix is the one of `2026-12-04-account-and-workspaces-design.md`, "Roles in this milestone".
Builds on `2026-12-05-workspace-by-slug.md`: every route runs the membership guard, so a workspace
the caller is not a member of, a missing one and a malformed slug are the same `404` `NOT_FOUND`.

## Who may do what to whom

The actor is the caller, the target is the member the route names.

| Actor  | May change the role of | To                           | May remove           |
| ------ | ---------------------- | ---------------------------- | -------------------- |
| owner  | admin, member, guest   | `admin`, `member` or `guest` | admin, member, guest |
| admin  | member, guest          | `member` or `guest`          | member, guest        |
| member | nobody                 | -                            | nobody               |
| guest  | nobody                 | -                            | nobody               |

- Nobody touches the owner, and nobody becomes owner: no route gives the role, so a workspace always
  has exactly one owner. An admin never touches another admin, and nobody changes their own role.
- Every member except the owner may remove themselves: that is leaving.
- A caller beyond their role is `403` `FORBIDDEN`. The check runs after the target is found, so an
  unknown target is `404` for every role.

## `GET /api/v1/workspaces/:slug/members`

Any role. `200` `{ "members": [{ "userId", "name", "email", "role", "joinedAt" }] }`: only these
public fields, `joinedAt` an ISO date. Sorted by role (owner, admin, member, guest), then by joining
date (oldest first). `401` without a valid token; `404` as above.

## `PATCH /api/v1/workspaces/:slug/members/:userId`

Body `{ "role": "admin" | "member" | "guest" }`. `owner` or any other value is `400`
`VALIDATION_FAILED` with `details` `{ "role": "INVALID" }`; so is a `:userId` that is not a uuid.

- `200` `{ "member": ... }`, the member as in the list, with the new role. Setting the role the
  target already has is `200`.
- `404` `NOT_FOUND`: the target is not a member of this workspace (another workspace's member
  included).
- `403` `FORBIDDEN`: the matrix does not allow it, including a role of `admin` set by an admin.

## `DELETE /api/v1/workspaces/:slug/members/:userId`

`204` with no body: the membership is gone, the account stays. `400` for a `:userId` that is not a
uuid; `404` and `403` as for `PATCH`. A user removed from the workspace gets `404` on it from then
on.

## `DELETE /api/v1/workspaces/:slug/members/me`

Leaving, for any role but owner: `204`. The owner gets `409` with the code `OWNER_CANNOT_LEAVE` and
stays a member: the workspace needs its owner. The same holds for `DELETE .../members/<own id>`.
Transferring ownership is a later feature.

## New error code

`OWNER_CANNOT_LEAVE` joins `ERROR_CODE`; it is only ever answered with `409`.

## Not in this change

Invite links, transferring ownership, deleting a workspace, pagination of the list, the web screens.
