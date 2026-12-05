# Workspace by slug: membership guard, open and rename

Spec for MY-415: `GET` and `PATCH /api/v1/workspaces/:slug`, the membership guard every later module
reuses, the last opened workspace of an account. Builds on `2026-12-05-workspaces.md`.

## Access

A route with `:slug` runs the membership guard after the auth guard. It finds the membership of the
caller in the workspace with that slug.

- No such workspace, a malformed slug, a workspace the caller is not a member of: the same `404`
  `NOT_FOUND`. The API does not tell the three apart.
- A member whose role the route does not allow: `403` `FORBIDDEN`. The caller can already see the
  workspace, so the status reveals nothing.
- The role is the one stored in the membership, never one sent by the client.

## `GET /api/v1/workspaces/:slug`

Any role. `200` `{ "workspace": { "id", "name", "slug", "role", "createdAt" } }` with the role of the
caller. A successful call stores the workspace as the last opened one of the caller. `401` without a
valid token; `404` as above.

## `PATCH /api/v1/workspaces/:slug`

Roles `owner` and `admin`. JSON body, every field optional, at least one required:

| Field  | Rule                         |
| ------ | ---------------------------- |
| `name` | trimmed, 1 to 100 characters |
| `slug` | the slug format              |

- `200` `{ "workspace": ... }` with the new values and the role of the caller. Setting the slug to the
  current one is not a conflict.
- `400` `VALIDATION_FAILED`: an empty body or a malformed field; `details` maps a field to its code.
- `401`, `404` as above; `403` `FORBIDDEN` for `member` and `guest`.
- `409` `CONFLICT` with `details` `{ "slug": "SLUG_TAKEN" }`: another workspace has the slug, as when
  creating with a chosen slug. Nothing is changed.

After a slug change the old slug is free and answers `404` to everybody.

## Last opened workspace

An account remembers one workspace. `GET /api/v1/workspaces` answers `{ "workspaces": [...],
"lastWorkspaceSlug": string | null }`: the slug of the last opened workspace, or `null` when none was
opened or the caller is no longer a member of it. Deleting the workspace clears it.

## New error code

`FORBIDDEN` joins `ERROR_CODE`; it is the default code of `403`.

## Not in this change

Deleting a workspace, members, invitations, changing roles, the web screens.
