# Projects: create, list, open

Spec for MY-491: the first three endpoints of a project in the API. Intent and the roles table are
in `2026-12-07-tasks-design.md` ("Projects", "Roles"); statuses, archive, rename, delete and project
guests are later issues and not part of this one.

## The project

A project lives in one workspace and has: `id`, `name`, `key`, `description`, `archivedAt`,
`createdAt`, `updatedAt`.

- `name`: trimmed, 1 to 100 characters.
- `description`: trimmed, up to 2000 characters, may be empty (the default).
- `key`: 2 to 5 Latin capital letters (`^[A-Z]{2,5}$`), unique in the workspace, never changed after
  creation. The same key may exist in another workspace. A lowercase key is rejected, not corrected.
- `archivedAt`: `null` for an active project; nothing in this issue sets it, the list simply carries
  it.
- Deleting a workspace deletes its projects.

## Key suggestion

`toProjectKey(name)` in `@atrium/shared` proposes a key for the form; the API never calls it.

- The name is transliterated as for a workspace slug (Ukrainian, with Russian letters) and cut into
  words of Latin letters and digits; words without a letter are dropped.
- Two or more words: the first letters of the first five words (`Mobile app` gives `MA`).
- One word: its first three letters (`Сайт` gives `SAI`, `Atrium` gives `ATR`).
- The result is upper case; fewer than two letters gives an empty string (no suggestion).

## `POST /api/v1/workspaces/:slug/projects`

Owner and admin. Body `{ name, key, description? }`; `201` `{ project }`.

- A member or a guest gets `403` `FORBIDDEN`; a stranger, or a missing workspace, `404`; no token
  `401`.
- An invalid body is `400` `VALIDATION_FAILED` with the field codes in `details` (`key: INVALID` for
  a malformed key, `name: REQUIRED`, `TOO_LONG`, ...).
- A key already used in this workspace is `409` `CONFLICT` with `details: { key: "KEY_TAKEN" }`, and
  nothing is stored.
- `project_created` is written to the workspace audit log in the same transaction, with `details`
  `{ projectId, name, key }` and no target.

## `GET /api/v1/workspaces/:slug/projects`

Every role of the workspace. `200` `{ projects }`: active and archived projects together, oldest
first. Owner, admin and member get every project of the workspace; a guest gets an empty list until
project guests exist (a later issue). A stranger gets `404`.

## `GET /api/v1/workspaces/:slug/projects/:key`

`200` `{ project }`. A project that does not exist, one of another workspace, and any project for a
guest are the same `404`. A malformed `key` is `400` `VALIDATION_FAILED`, like a malformed id
elsewhere.

## Not in this change

Rename, archive, restore, delete, project guests, statuses (and copying them at creation) and the
web screens. The web gets only what its typed icon map and locales demand: an icon and a one-line
text for `project_created`, and the text of `KEY_TAKEN`.
