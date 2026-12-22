# Attachments of tasks in the API

**Behavior change (three new endpoints, a new field of a task, uploads for guests).** A task holds
files: screenshots, documents, archives.

## Endpoints

Under `/api/v1/workspaces/:slug/projects/:key/tasks/:number/attachments`.

| Method and path         | Body         | Answer                | Who                           |
| ----------------------- | ------------ | --------------------- | ----------------------------- |
| `GET /`                 | none         | `200` `{attachments}` | everyone who sees the task    |
| `POST /`                | `{ fileId }` | `201` `{attachment}`  | everyone who may comment      |
| `DELETE /:attachmentId` | none         | `204`                 | who added it; not a guest too |

"Everyone who may comment" is every role in the projects they see, a guest included. An attachment
is removed by the person who added it, and by an owner, an admin or a member, whoever added it.

An attachment: `id`, `name`, `mime`, `size`, `createdBy` (`id`, `name`, `avatarUrl`; or `null`),
`createdAt`, `url`, `previewUrl` (`null` unless a picture), `expiresAt`. The list is whole, the
oldest first, at most 20. The links work as the links of files (`2026-12-22-my-552-api-file-links`):
a picture opens inline, any other file downloads under its name; a saved picture keeps the name too.
A picture is stored as WebP, whatever its name ends with.

| Status and code                | When                                                       |
| ------------------------------ | ---------------------------------------------------------- |
| `400` `VALIDATION_FAILED`      | a malformed path, or `fileId` missing or not a uuid        |
| `401` `UNAUTHORIZED`           | no or a bad token                                          |
| `403` `FORBIDDEN`              | removing: a guest who did not add it                       |
| `404` `NOT_FOUND`              | no such workspace, project, task (one in the trash too) or |
|                                | attachment; no such file of the caller in the workspace    |
| `409` `PROJECT_ARCHIVED`       | adding and removing in an archived project; reading works  |
| `409` `TASK_ATTACHMENTS_LIMIT` | the task holds 20 attachments                              |
| `409` `CONFLICT`               | the file is already attached                               |
| `422` `FILE_PURPOSE_MISMATCH`  | not a file of the purpose `attachment`                     |
| `422` `FILE_NOT_CONFIRMED`     | the upload is not confirmed                                |

A file that was attached once is never attached again: after the removal it is `404`.

## Uploads

`POST /workspaces/:slug/files` and `.../files/:id/confirm` answer a guest for the purpose
`attachment`; an icon stays `403`. `POST .../files/links` stays `403` for a guest.

A confirmed picture of the purpose `attachment` also has a preview: WebP, at most 480 px on the long
side, never enlarged.

## A task

`attachmentCount` is a field of a task wherever a task is answered: the list, the board, one task,
my tasks, the socket events, MCP results. MCP has no tool for attachments and answers no links.

## History and events

- The feed of a task gets `attachment_added` (`before: null`, `after: {name}`) and
  `attachment_removed` (`before: {name}`, `after: null`).
- The project's room gets `attachment:added` (`originId`, `projectId`, `taskId`, `attachment`) and
  `attachment:removed` (`originId`, `projectId`, `taskId`, `attachmentId`). No `task:updated` is
  sent: the count follows from these events.

## Life of a file

- A task in the trash keeps its files; its attachments answer `404` until it is restored.
- A removed attachment releases its file at once.
- A task deleted for good, by hand or by the nightly purge, and a deleted project or workspace take
  their files out of the storage shortly after; with Redis down, the next night.
- An uploaded file that was never attached is removed by the nightly sweep after two days.
