# Attachments of tasks in the API

MY-538. Builds on the upload, the links and the assignment of files (`2026-12-22-my-551`, `-my-552`,
`-my-554`, `-my-555`). Spec: `ai/superpowers/specs/2026-12-22-my-538-api-task-attachments.md`;
decisions `s3-file-storage`, `uploads-are-confirmed-by-the-api`, `file-links-signed-by-the-hour`.

## Model

- `task_attachments`: `id`, `task_id`, `file_id` (unique), `created_by_id`, `created_at`; both
  relations cascade, `created_by_id` has no foreign key, as the author of a comment. Index
  `(task_id, created_at, id)`.
- `files.preview_key`, nullable: the reduced copy of a picture.
- `files.attached_at`, nullable: the file has been an attachment. Index `(purpose, released_at)` for
  the two sweeps.
- `TASK_EVENT_TYPE` gets `attachment_added` and `attachment_removed`.

One migration, additive.

## Preview

Made at the confirmation, which already holds the image: a WebP of at most 480 px on the long side
from the re-encoded picture, never enlarged, at `<permanent key>-preview`. At attaching it would
mean reading the object back inside the request. Only the purpose `attachment` has one. Every
removal takes the keys of a file from one function: `tmp/`, the permanent key and the preview.

## Module

`tracker/tasks/attachments`, a sub-feature with its own repository: controller, service, swagger.
`platform/files/attachments` (`AttachmentUrlsService`) signs the link and the preview link.
`ProjectsModule` and the trash import nothing new.

## Adding and removing

- Adding is one transaction: lock the active task (`FOR NO KEY UPDATE`, which serializes additions
  and a move to the trash), count against the limit of 20, `assertTakeable` (locks the file), refuse
  a file that is already attached, set `attached_at`, insert, record the history. The event goes
  after the commit.
- Removing: delete the row, release the file and record the history in one transaction; after the
  commit the file is queued and the event sent.

## Files of deleted tasks

The cascade drops the attachment rows with the task, the project or the workspace and leaves files
with `attached_at` set and no row. That state is the whole bookkeeping: no id is collected before a
deletion and no query runs per file.

- `FileCleanupService.removeDetached` releases all such files with one statement and removes the
  released files in batches.
- `task.purged` (the trash, by hand) and `project.deleted` queue the job
  `remove-detached-attachments` of `file-removal`.
- `trash-purge` calls `removeDetached` itself: the maintenance console script has no queues.
- A lost job or a crash after the commit leaves them to the nightly `remove-orphaned-files`, which
  releases detached files whatever their age.
- A deleted workspace removes all its files already.

## Files never attached

The nightly sweep of unused files also takes a `ready` `attachment` file with no attachment row
older than two days.

A later task that puts pictures inside markdown (MY-559) must not let them fall under this: if it
uses the purpose `attachment`, the text has to record its files (an attachment row, or a table of
its own that the condition of the unused and the detached sweep names); a purpose of its own needs
its own rule of being in use.

## Guests

The start and the confirmation of a workspace upload open to every role; `FilesService` already
refuses icons to anyone but an owner or an admin. The batch route of links stays closed to guests:
the list of attachments answers its own links, for tasks the caller sees.

## Count

`attachmentCount` is a part of the task, read as a `_count` in the select of the task, so lists and
the board make no query per task.

## Other things that touch tasks

Nothing in the product copies a task. Task templates hold no files. A subtask is a task with its own
attachments; a change of parent moves nothing.

## Links

A file with the purpose `attachment` keeps its name in the disposition of an inline picture too, so
saving it gives the uploaded name. Avatars and icons stay as they are: their names would show what
the person called the file.

## Commits

1. `docs:` this plan and the spec.
2. `feat:` the schema and its migration.
3. `feat:` a preview of an attached picture and its removal.
4. `feat:` a picture that is attached keeps its name in its link.
5. `feat:` a guest uploads an attachment.
6. `feat:` the number of attachments of a task.
7. `feat:` the contract.
8. `feat:` the endpoints, the history and the events.
9. `feat:` the files of attachments of deleted tasks and never attached ones are removed.
10. `docs:` rules and maps.

## Verification

Unit and e2e on the fake Prisma, storage and queue; integration on PostgreSQL, Redis and the storage
(two additions at the limit, an addition against the sweep, query counts, an empty storage after a
permanent deletion); the migration on an empty database and on one with rows, with the drift check;
the whole integration suite in two shards; curl on a running server; `pnpm verify`.
