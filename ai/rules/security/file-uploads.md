# Security: file uploads

Every file goes through `modules/platform/files` (decision `uploads-are-confirmed-by-the-api`); a
feature with files adds a purpose there, never a second way of uploading.

- A purpose states its types, its largest size and its image size (`FILE_RULES` in
  `packages/shared`). An account purpose has its owner; a workspace purpose names its roles.
- The type a client declares is a claim: the confirmation checks the size of the object and the
  signature of its content. SVG, HTML and executables are never accepted as types.
- Images are only PNG, JPEG and WebP and are always re-encoded, so no metadata (EXIF, GPS) is kept,
  with a limit on the input pixels.
- A text type has no signature to check: only a zero byte in the first 64 KiB refuses it, so its
  content is not proven. Whatever reads an attachment serves it as a download with its stored type
  and `nosniff`, never inline.
- A key is built by the server, never holds the name of the client's file, and a `ready` object is
  never overwritten. An answer holds a file id, never a key or a ready URL.
- An object is found by its row: the row is removed only after the object, and `files` has no
  foreign key, so a deletion of an owner cannot take the row away in silence.
- A file is read by id together with its uploader and its workspace; another one's is `404`.
- The attachment is never loaded into memory whole.
