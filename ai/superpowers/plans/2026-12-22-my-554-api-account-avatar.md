# Avatar of an account in the API

MY-554. Builds on the upload and the read links (`2026-12-22-my-551-api-file-upload`,
`2026-12-22-my-552-api-file-links`). Spec:
`ai/superpowers/specs/2026-12-22-my-554-api-account-avatar.md`; decisions `s3-file-storage`,
`uploads-are-confirmed-by-the-api`, `file-links-signed-by-the-hour`.

## Model

- `users.avatar_file_id`, nullable, unique, a reference to `files` with `ON DELETE SET NULL`.
  `files` still has no foreign keys of its own.
- `files.released_at`, nullable: nothing uses the file any more, it waits for removal. A released
  file is never set again.

## Setting and removal

- `PUT /account/avatar` and `DELETE /account/avatar` beside the other account routes.
- One transaction: lock the user row (`SELECT ... FOR UPDATE`, which also answers the current
  avatar), check the file, write the new id, release the old file. Two requests of one user are
  serialized by the lock, and only the owner can set a file, so a released file cannot return. The
  check locks the file row too, so the sweep and a change cannot both take the file.
- After the commit the released file goes to the `file-removal` queue, not awaited.
- The check and the release live in `platform/files/assignment`, told the purpose and the owner, so
  an icon can use them later.

## Removal

- Job `remove-released-file`: the object, then the row.
- The nightly `remove-orphaned-files` also releases confirmed avatar files that no user points at
  and are older than two days (a file is confirmed within one day of its start, so one just
  confirmed is not taken), each under a lock of its row, and removes every released file. The lock
  is of the file, not of the user: `platform/files` then needs nothing of `identity`.

## Image

An avatar is cropped to a centred square and scaled to 256×256, a smaller one enlarged. Icons are
unchanged.

## Links

- `avatarUrlSchema` is part of `userSchema`; the other schemas of a person take it from there.
- `platform/files/avatars`: `AvatarUrlsService` signs each distinct file of an answer once over
  `FileLinksService`. Queries select the file of the avatar nested, so there is no query per row.
- MCP: a global interceptor of `identity/mcp` drops `avatarUrl` from every tool result, so a shared
  type cannot leak it, now or later.
- The web app gets the two error texts, the new job label and its fixtures.

## Commits

1. `docs:` this plan and the spec.
2. `feat:` the avatar is 256×256.
3. `feat:` `avatarUrl` in every answer with a person, not in MCP, with the schema.
4. `feat:` the endpoints of the avatar and the removal of the replaced file.
5. `feat:` the nightly sweep of unused avatars.
6. `docs:` rules and maps.

## Verification

Unit and e2e on the fake Prisma, storage and queue; integration on the real database and storage
(race of two changes, the sweep); the migration on a database with rows and on an empty one with the
drift check; the whole integration suite in two shards; curl on a running server; a measurement of a
list of 100 people; `pnpm verify`.
