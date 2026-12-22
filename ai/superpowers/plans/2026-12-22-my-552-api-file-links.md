# File links and removal with a workspace

Builds on `2026-12-22-my-551-api-file-upload` and the decisions `s3-file-storage` and
`uploads-are-confirmed-by-the-api`.

## Links

- `StorageService.signDownload` presigns a `GET` with `@aws-sdk/s3-request-presigner`, overriding
  the content type, the disposition and the cache control; the time of signing and the lifetime are
  its arguments.
- `FileLinksService` of `platform/files` rounds the time down to the hour, gives two hours and
  builds the disposition. It reads only `ready` rows of the workspace of the request. It is not
  exported until a module needs it.
- The route is `POST`, since a hundred ids do not belong in a query string.
- A guest gets `403` by `@WorkspaceMember(...NON_GUEST_ROLES)`, not an empty list: the API answers a
  role a route does not allow with `403`, and the upload routes already do. A later task opens
  attachments to a guest once a file belongs to a task.

- No MCP tool: no tool answers a file id yet, and tools take no uuids (`mcp-endpoint`).

## Removal

- `StorageService.removeObjects` calls `DeleteObjects` (at most 1000 keys) and answers the keys the
  storage reports in `Errors`: that call fails per key inside a successful response.
- `FileCleanupService.removeOfWorkspace` walks the rows of the workspace by id in batches of 500 (a
  pending row has two keys). A row is deleted only when all its keys are gone, and only if no
  confirmation claimed it meanwhile, so a confirmation in flight cannot leave an object without a
  row. A key that fails is reported by an error after the last batch, so the job retries and one bad
  object does not hold the rest.
- A listener of `workspace.deleted` in `files/removal` adds a job to the new queue `file-removal`
  without awaiting it, as the notifications do: with Redis down the client would wait for the
  connection, and the request must neither hang nor fail. A lost job is logged and left to the
  sweep. The queue has no schedule, so it is not in the admin list.
- `FileCleanupService.removeOrphaned` groups the files by workspace, asks `WorkspaceAccessService`
  which of those ids exist and removes the files of the others. It runs as the maintenance job
  `remove-orphaned-files`. The ids of workspaces with files are few enough to read at once.

## Rule to correct

`ai/rules/security/file-uploads.md` asks for `nosniff` on attachments. Amazon S3 can override only
`Cache-Control`, `Content-Disposition`, `Content-Encoding`, `Content-Language`, `Content-Type` and
`Expires` of a `GET`, and no metadata of an object produces `X-Content-Type-Options`. What protects
is the attachment disposition and the separate origin of the storage.

## Commits

1. `docs:` this plan and the spec.
2. `feat:` the contract of file links.
3. `feat:` the presigned download and the batch removal of the storage.
4. `feat:` the endpoint of links.
5. `feat:` the removal of the files of a deleted workspace.
6. `feat:` the nightly sweep of orphaned files, with its name in the admin panel.
7. `docs:` the decision record, the rules and the maps.

## Verification

Unit and e2e on the fake Prisma, storage and queue; integration on the real storage (a link opens,
expires, a PDF downloads) and on a real queue; the whole integration suite in two shards; curl on a
running server; `pnpm verify`.
