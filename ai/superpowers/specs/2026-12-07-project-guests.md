# Project guests

Spec for MY-493: which projects a guest of a workspace sees, and how an owner or an admin adds and
removes them. Intent and the roles table are in `2026-12-07-tasks-design.md` ("Projects", "Roles");
the endpoints of a project itself are in `2026-12-07-api-projects.md`.

## Rules

- A guest (role `guest` of the workspace) sees only the projects they were added to, and inside them
  everything. A project they were not added to answers like a missing one.
- Only a member of the workspace with the role `guest` can be added to a project.
- Guests are managed in an archived project too: it is access, not content.
- Owner, admin and member see every project as before; nothing changes for them.

## Visibility for a guest

- `GET /api/v1/workspaces/:slug/projects` lists only the projects the caller was added to, oldest first,
  active and archived together; a guest in no project gets an empty list.
- `GET .../projects/:key` opens one of them; any other key, existing or not, is `404`.
- The guest rows go with their project (a deleted project) and with the membership (the guest left, was
  removed or the workspace was deleted), so the project answers `404` right after.

## Role changes

- Promoting a guest (to `member`, `admin` or by the ownership transfer to `owner`) deletes their guest
  rows in the same transaction: a former guest holds no leftovers.
- Demoting a member to `guest` starts them with no projects: they see none until added.

## `GET /api/v1/workspaces/:slug/projects/:key/guests`

Owner and admin. `200` `{ guests }`: `userId`, `name`, `email`, `addedAt`, the first added first.

## `POST /api/v1/workspaces/:slug/projects/:key/guests`

Owner and admin. Body `{ userId }`; `201` `{ guest }` (the same shape).

- `userId` is not a uuid: `400` `VALIDATION_FAILED`.
- A user who is not a member of the workspace: `404`, as for a member route.
- A member whose role is not `guest`: `422` `NOT_A_GUEST`, new in `ERROR_CODE`.
- A guest already in the project: `409` `CONFLICT`; nothing is stored twice.
- `project_guest_added` is written to the workspace audit log in the same transaction: `targetId` is the
  guest, `details` `{ projectId, name, key }`.

## `DELETE /api/v1/workspaces/:slug/projects/:key/guests/:userId`

Owner and admin. `204`. A user who is not a guest of this project: `404`. `project_guest_removed` is
written in the same transaction with the same target and details.

## Access, errors

- A member and a guest of the workspace get `403` on the three routes; a stranger and a missing
  workspace `404`; no token `401`. A missing project, one of another workspace and a malformed key
  behave as in `GET :key` (`404`, `400`).
- Removing a guest from the assignees of tasks is a later issue (tasks, phase 3).
