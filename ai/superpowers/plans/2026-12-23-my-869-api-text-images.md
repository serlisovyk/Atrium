# MY-869: pictures in texts (API)

Spec: `ai/superpowers/specs/2026-12-23-my-869-api-text-images.md`. Decisions that hold:
`s3-file-storage`, `uploads-are-confirmed-by-the-api`, `file-links-signed-by-the-hour`,
`repository-per-model-access-leaf`, `transactions-through-run-transaction`. A new one is written:
`2026-12-23-pictures-in-texts`.

## The reference

`![name](atrium-file:<id>)` in a markdown text. `packages/shared` (`files`) holds the pattern of
`atrium-file:<id>` and `toFileReference(id)`; the web part parses texts with the same pattern.

## The texts

`Task.description`, `TaskComment.body`, `Project.description`, `TaskTemplate.description`. No other
place keeps a copy: `TaskEvent` of a description change has `before` and `after` of `null`, a
notification keeps counts and dates, audit details keep names, a saved item keeps ids.

## Where the search lives

A leaf module `tracker/text-images`: its own repository with one read-only statement over the four
tables, as `search` reads the models of others and as the access leaves do. It imports only
`PrismaService` and the visibility condition of `tracker/projects/access`, so `platform/files`
imports it without a cycle and reaches no model of the tracker. Rejected: a method per owner (four
queries, and `files` importing `tasks`, which imports `files`).

- `findVisibleIds(visibility, userId, ids)`: the texts of the projects a guest sees, tasks in the
  trash left out (a guest reads no text of them).
- `findReferencedIds(ids)`: every text of every workspace, the trash and archived projects included.

One statement for any number of ids: it reads the texts that hold the scheme, takes the ids out of
them and intersects with the asked ones. The guest's one is scoped by `project_id`; the sweep's one
reads the four tables once per batch.

## Links

`POST /workspaces/:slug/files/links` opens to every role; a new `WorkspaceFileLinksService` takes
over `FileLinksService.listInWorkspace`. A guest gets a link only for a `ready` picture of the
purpose that they uploaded or that a visible text holds; the text is searched only for the others.

## The sweep

In `removeOrphaned` of `FileCleanupService`, before the released files are removed: batches by id of
`ready`, unreleased `text_image` files older than 7 days; the batch is searched; the unwritten ones
are released in one transaction that locks their rows and searches again. `UNUSED_FILE_WHERE` lists
its purposes, so it never takes them.

## Commits and checks

1. spec and plan; 2. the purpose with its migration and upload; 3. the reference and the links;
2. the sweep; 5. docs. Each with its test first. Checks: the migration on an empty and a filled
   database with the drift check, `EXPLAIN` of both statements on a few thousand rows, the
   integration suite, the manual check with curl, `pnpm verify`.
