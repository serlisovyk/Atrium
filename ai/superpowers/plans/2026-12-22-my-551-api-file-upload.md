# File upload in the API

MY-551. One way to upload for every feature with files: the browser sends the bytes to the storage
by a presigned POST, then the API checks and processes the file and moves it to its permanent key.
Spec: `ai/superpowers/specs/2026-12-22-my-551-api-file-upload.md`; builds on decision
`s3-file-storage`.

## Model

`files`: `id`, `workspaceId?`, `uploadedById`, `purpose`, `key` (unique), `name`, `mime`, `size`,
`status` (`pending`, `ready`), `claimedAt?`, `createdAt`.

- **No foreign keys.** A cascade would drop the row when a workspace or a user is deleted and leave
  an object nobody can find; `SetNull` would turn a workspace file into an account file; `Restrict`
  would block the deletion of a workspace. The row survives with its ids, so the files of a deleted
  owner can be found and removed later. Users are banned, not deleted.
- Indexes: `(status, createdAt)` for the nightly sweep, `workspaceId` and `uploadedById` for the
  files of one owner, `key` unique.
- `claimedAt` is the lock of a confirmation, not a status.

## Module

`modules/platform/files`: the controller (both path families), `FilesService` (start, confirm),
`FileContentService` (check the object, produce the permanent one), a repository, utils for the
content type and the re-encoding; the sweep is its sub-feature `cleanup/`, so the maintenance
console script needs no controller. `common/storage` gains the presigned POST
(`@aws-sdk/s3-presigned-post`), `HeadObject`, a range read, a server-side copy and the builders of
the permanent keys. `packages/shared` gains the `files` topic.

## Confirmation

1. Read the row by id, uploader and workspace (`null` for an account file). `ready` answers itself.
2. Claim it with one conditional update (`claimedAt` empty or older than two minutes, the row
   younger than a day). No row claimed: `409`.
3. `HeadObject` of `tmp/<uuid>`; the size must be the declared one.
4. Image: read the object, check the signature, re-encode, `PutObject` under the permanent key.
   Other: read the first 64 KiB, check the signature (a text: no zero byte), `CopyObject` under the
   permanent key.
5. One conditional update: permanent key, `ready`, the final type and size, the claim dropped.
6. Remove `tmp/<uuid>`; a failure is logged and left to the lifecycle rule.

- A rejected file: the object and then the row are removed, `422`.
- A missing object: `422`, the row stays, so the client can upload and confirm again.
- A storage or database failure: the claim is dropped and the answer is `500`; a retry works.
- The process dies between 4 and 5: the row stays `pending` with `tmp/` in place. After the claim
  expires a retry does the work again; without a retry the sweep removes the row and both objects.
- The permanent key is `users/<user id>/<uuid>` or `workspaces/<workspace id>/<uuid>` with the uuid
  of the temporary key, so the row always leads to it. Only the holder of the claim writes it, and a
  `ready` row is never processed again.
- The browser can post to `tmp/` again while its form lives. An image is checked and re-encoded from
  the same bytes; a range read and a copy demand the `ETag` of the `HeadObject`.

## Choices

- Images are PNG, JPEG and WebP for every purpose, attachments included: all are re-encoded to WebP,
  turned upright and without metadata, so no upload leaks a place or a camera. Sizes: avatar 512,
  icons 256 (both cropped to a square), attachment 4096 on the longer side; nothing is enlarged. At
  most 50 million pixels, which lets a 48 MP photo in.
- GIF is left out (re-encoding it keeps either every frame, at a multiplied cost, or one); an
  animated WebP keeps its first frame. SVG and HTML are refused. The legacy `.doc`, `.xls`, `.ppt`
  share their signature with Windows installers and are left out.
- A text type (plain text, CSV, Markdown, JSON) is accepted when the first 64 KiB hold no zero byte;
  no signature is looked for, since two bytes such as `BM` or `MZ` start ordinary texts too. Its
  content is not proven; the next task serves such a file as a download.
- A ZIP-based document whose markers lie beyond the first 64 KiB reads as a plain ZIP and is
  refused.
- Memory: an attachment that is not an image is never loaded (a range read and a copy in the
  storage). An image is held whole: measured on a 27 MB, 49 MP JPEG, the peak of the process was
  about 350 MB. libvips runs on the four threads of libuv, so about four decode at once; the rate
  limit of the start bounds the rest.
- Rights: an avatar is uploaded by its owner; a workspace or project icon by owner and admin; an
  attachment by everyone but a guest (a guest changes only the status of a task). A guest uploads
  only an avatar.
- The start is limited to 30 a minute per address; the presigned form lives five minutes and takes
  exactly the key, the type and at most the declared size.
- No MCP tools: a tool call cannot carry the bytes of a file.
- The web app gets only texts: the five error codes among the form errors, and the names of the jobs
  `deadline-reminders` and `remove-abandoned-uploads` in the admin panel. No upload code.

## Dependencies

`sharp` 0.35 (native, prebuilt `@img/*` packages as optional dependencies, no build script),
`file-type` 22 (ESM, loaded by `require` of Node 24), `@aws-sdk/s3-presigned-post` of the version of
the S3 client.

## Sweep

The maintenance queue gets `remove-abandoned-uploads` (nightly): `pending` rows older than a day
with no live claim, in batches; their `tmp/` and permanent objects, then the rows.

## Commits

1. `docs:` this plan and the spec.
2. `feat:` the shared contract of files.
3. `feat:` the presigned upload and the object reads of the storage.
4. `feat:` the table, the module and its endpoints.
5. `feat:` the nightly removal of abandoned uploads.
6. `docs:` the decision record, the rules and the maps.

## Verification

Unit and e2e on the fake Prisma and a fake storage; integration on the real storage through the
presigned form; the migration on a database with rows and on an empty one, with the drift check; the
whole integration suite in two shards; curl on a running server; `pnpm verify`.
