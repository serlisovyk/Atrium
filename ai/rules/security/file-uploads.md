# Security: file uploads

Every file goes through `modules/platform/files` (decision `uploads-are-confirmed-by-the-api`); a
feature with files adds a purpose there, never a second way of uploading.

- A purpose states its types, its largest size and its image size (`FILE_RULES` in
  `packages/shared`). An account purpose has its owner; a workspace purpose names its roles.
- The type a client declares is a claim: the confirmation checks the size of the object and the
  signature of its content. SVG, HTML and executables are never accepted as types.
- Images are only PNG, JPEG and WebP and are always re-encoded, so no metadata (EXIF, GPS) is kept,
  with a limit on the input pixels. A picture of an attachment also gets a WebP preview.
- A text type has no signature to check: only a zero byte in the first 64 KiB refuses it, so its
  content is not proven.
- A key is built by the server, never holds the name of the client's file, and a `ready` object is
  never overwritten. An answer holds a file id, never a key or a ready URL.
- A feature takes a file through `files/assignment`, inside a transaction: own, confirmed, of its
  purpose, under a lock of the row. A replaced file is released and never taken again.
- A markdown text holds a file only as `atrium-file:<id>` (`toFileReference` of `@atrium/shared`),
  never as a URL, and only a file of the purpose `text_image`. An id in a text is untrusted: it
  opens nothing outside the workspace of the request.
- A guest uploads attachments and pictures of texts only. The links of attachments come with a task
  they see; the batch route gives a guest only pictures of texts: their own uploads and those a text
  of a project of theirs holds (decision `pictures-in-texts`).
- The web app shows a picture of a text only through the batch route (`shared/markdown`); any other
  address is a link and is never loaded (decision `external-pictures-not-loaded`).
- A new kind of markdown text is added to `tracker/text-images`, or the sweep removes its pictures.
- A removal takes every object of a file (`toObjectKeys`): the upload, the stored one, the preview.
  An attachment dropped with its task or project keeps `attached_at` and no row: that state alone
  marks its file for removal.
- An answer carries `avatarUrl` only beside a person it already shows, and `iconUrl` only on a
  workspace or a project given as an object; MCP results carry neither.
- An object is found by its row: the row is removed only after the object, and `files` has no
  foreign key, so a deletion of an owner cannot take the row away in silence.
- A file is read by id together with its uploader and its workspace; another one's is `404`, and a
  list of links leaves it out (decision `file-links-signed-by-the-hour`).
- A link serves the stored type; only an image (re-encoded, so proven) is inline, every other file
  is an attachment. S3 cannot add `nosniff` to such an answer: what protects is the attachment
  disposition and the separate origin of the storage, which never holds a session of the app.
- The attachment is never loaded into memory whole.
