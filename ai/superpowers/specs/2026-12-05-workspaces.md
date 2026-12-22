# Workspaces: create and list

Spec for MY-414: the `Workspace` and `Membership` models, `POST /api/v1/workspaces` and
`GET /api/v1/workspaces`. Roles, a workspace by slug, renaming and invitations are later issues
(MY-415 and on). The wider model is in `2026-12-04-account-and-workspaces-design.md`.

## Data

A `Workspace` has an id, a name, a unique slug and creation and update dates. A `Membership` joins a
user and a workspace with a role: `owner`, `admin`, `member` or `guest`; a user has at most one
membership per workspace. Deleting a user or a workspace deletes its memberships.

## Slug

Lowercase latin letters, digits and hyphens, no hyphen at the start or the end, 3 to 48 characters.
The slug is unique across the server.

A slug built from the name:

1. The name is lowercased and transliterated letter by letter by the official Ukrainian
   transliteration (Resolution of the Cabinet of Ministers of 2010, No. 55), plus the Russian
   letters: `ы` is `y`, `э` is `e`, `ъ` is dropped, `ё` is `yo` at the start of a word and `io`
   after it. Apostrophes and `ь` are dropped, `зг` is `zgh`, and `є ї й ю я` have an initial form
   (`ye yi y yu ya`) and an inner one (`ie i i iu ia`). `Мій простір` becomes `mii-prostir`.
2. Every other character becomes a hyphen; runs of hyphens collapse, the edges are trimmed, the
   result is cut to 48 characters.
3. A result shorter than 3 characters (an empty one included: `!!!`, an emoji) is `workspace`.
4. If the slug is taken, `-2`, `-3`, ... is appended until a free one is found; the base is cut so
   that the suffix still fits in 48 characters.

A slug sent by the client is used as is and is never changed.

## `POST /api/v1/workspaces`

Behind the guard, JSON body:

| Field  | Rule                                     |
| ------ | ---------------------------------------- |
| `name` | trimmed, 1 to 100 characters             |
| `slug` | optional; the format above, kept as sent |

Unknown fields are ignored; a client never sends an id, a role or a date.

- `201` `{ "workspace": { "id", "name", "slug", "role", "createdAt" } }`: the caller is the `owner`.
- `400` `VALIDATION_FAILED`: a missing or malformed field; `details` maps it to its field code
  (`slug` that breaks the format is `INVALID`, a short one `TOO_SHORT`).
- `401` `UNAUTHORIZED`: no or a bad token.
- `409` `CONFLICT` with `details` `{ "slug": "SLUG_TAKEN" }`: the client's own slug is taken. A slug
  built from the name never gives `409`.

The workspace and the owner's membership are created in one statement: both or neither. Two
concurrent requests for one slug give one `201`; the unique constraint decides.

## `GET /api/v1/workspaces`

Behind the guard. `200` `{ "workspaces": [...] }`: only the workspaces the caller is a member of,
each with the caller's role, oldest membership first; an empty list is `200`. Another user's
workspace is never listed. `401` without a valid token.

## New error code

`SLUG_TAKEN` joins `FIELD_ERROR_CODE`; the web app translates it under `errors.field`.

## Not in this change

A workspace by slug or id, the membership guard, renaming, changing the slug, deleting, inviting,
changing roles, the web screens.
