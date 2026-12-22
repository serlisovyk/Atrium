# Projects: rename, archive, restore, delete

Spec for MY-492: the rest of the project lifecycle in the API. The project, its key rules and the
three read and create endpoints are in `2026-12-07-api-projects.md`; the intent is in
`2026-12-07-tasks-design.md` ("Projects"). Project guests and statuses are later issues.

Every route is under `/api/v1/workspaces/:slug/projects/:key`. A stranger, a missing workspace and a
project that does not exist (or that the caller may not see) are `404`; no token is `401`; a
malformed `key` is `400` `VALIDATION_FAILED`; a role the route does not allow is `403` `FORBIDDEN`.

## `PATCH .../projects/:key`

Owner and admin. Body `{ name?, description? }`, at least one; the same rules as at creation (name
trimmed, 1 to 100 characters; description trimmed, up to 2000, may be empty). The key is never
changed and is not accepted. `200` `{ project }`.

- An empty body, or one without `name` and `description`, is `400` `VALIDATION_FAILED`.
- An archived project is `409` `PROJECT_ARCHIVED`: restore it first.
- A changed name writes `project_renamed` to the workspace audit log in the same transaction,
  `details` `{ projectId, key, from, to }`. A change of the description alone writes no event, as
  for a workspace.

## `POST .../projects/:key/archive` and `POST .../projects/:key/restore`

Owner and admin. No body; `200` `{ project }` with `archivedAt` set (archive) or `null` (restore).

- `project_archived` and `project_restored` are written in the same transaction, `details`
  `{ projectId, name, key }`.
- Archiving an archived project, and restoring an active one, answers `200` with the project as it
  is and writes no event.
- The project stays in the list and opens by its key; `archivedAt` marks it.

## Writing into an archived project

An archived project is read-only. Every write into it answers `409` with the error code
`PROJECT_ARCHIVED` (the `CONFLICT` status, its own code). The rule is one method of the projects
service: find a project for writing, which answers `404` when the caller may not see the project and
`409 PROJECT_ARCHIVED` when it is archived. Rename uses it now; tasks, comments and time will.
Archive, restore and delete do not: they work on an archived project.

## `DELETE .../projects/:key`

Owner only (an admin gets `403`). Body `{ key }`: the key of the project, typed as the confirmation;
`204` without a body.

- A key that differs from the project's is `400` `VALIDATION_FAILED` with `details`
  `{ "key": "INVALID" }`; nothing is deleted. A missing body is `400` too.
- Active and archived projects can be deleted. The project goes with everything in it, and its key
  is free again for a new project of the workspace.
- `project_deleted` is written in the same transaction, `details` `{ projectId, name, key }`; the
  audit events of the project stay.
