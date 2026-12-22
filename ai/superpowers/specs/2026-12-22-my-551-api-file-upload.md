# File upload in the API

**Behavior change (new endpoints).** A signed-in user uploads a file in three steps: asks the API
for an upload, posts the bytes to the storage with the form it got, confirms. No answer holds a URL
for reading the file.

## Endpoints

| Method and path (under `/api/v1`)          | Who                       | Answer |
| ------------------------------------------ | ------------------------- | ------ |
| `POST /files`                              | any user                  | `201`  |
| `POST /files/:id/confirm`                  | the uploader              | `200`  |
| `POST /workspaces/:slug/files`             | owner, admin, member      | `201`  |
| `POST /workspaces/:slug/files/:id/confirm` | the uploader, a non-guest | `200`  |

Start body: `purpose`, `name` (1 to 255 characters after trimming, no control characters), `size` in
bytes, `mime`. `/files` takes the purpose `avatar`; the workspace path takes `workspace_icon` and
`project_icon` (owner and admin) and `attachment`.

| Purpose                                    | Largest size | Types        |
| ------------------------------------------ | ------------ | ------------ |
| `avatar`, `workspace_icon`, `project_icon` | 5 MiB        | images       |
| `attachment`                               | 25 MiB       | images, more |

Images: `image/png`, `image/jpeg`, `image/webp`. An attachment also takes PDF; `docx`, `xlsx`,
`pptx`, `odt`, `ods`, `odp`; ZIP, 7z, RAR, gzip; MP4, WebM, QuickTime; MP3, WAV, Ogg; plain text,
CSV, Markdown and JSON. A text type is accepted when the first 64 KiB hold no zero byte.

Start answer: `{ file, upload: { url, fields } }`. The client posts `multipart/form-data` to `url`
with every field, then the file as `file`, within five minutes. The storage refuses another key or
type, an empty body and one larger than the declared size.

A file is `{ id, purpose, name, mime, size, status, createdAt }`, `status` `pending` or `ready`.
Confirmation answers `{ file }`. An image comes out as `image/webp` with its new size, upright and
without EXIF; the name stays as sent.

## Errors

| Status and code                   | When                                                      |
| --------------------------------- | --------------------------------------------------------- |
| `400` `VALIDATION_FAILED`         | a body or an id that fails its schema, `details` by field |
| `401` `UNAUTHORIZED`              | no or bad token                                           |
| `403` `FORBIDDEN`                 | a guest on a workspace path, a member asking for an icon  |
| `404` `NOT_FOUND`                 | no such workspace or file of the caller there             |
| `409` `FILE_CONFIRMATION_RUNNING` | another confirmation of the file is at work               |
| `422` `FILE_NOT_UPLOADED`         | the storage has no object; upload and confirm again       |
| `422` `FILE_SIZE_MISMATCH`        | the object is not of the declared size                    |
| `422` `FILE_TYPE_MISMATCH`        | the content is not of the declared type                   |
| `422` `FILE_IMAGE_INVALID`        | an image that cannot be decoded or has too many pixels    |
| `429` `TOO_MANY_REQUESTS`         | more than 30 starts a minute from one address             |

After `FILE_SIZE_MISMATCH`, `FILE_TYPE_MISMATCH` and `FILE_IMAGE_INVALID` the file is gone: its
object and its row are removed, and a repeated confirmation answers `404`.

A confirmation of a `ready` file answers it again. A file that was not confirmed within a day
answers `404` and is removed by a nightly job.
