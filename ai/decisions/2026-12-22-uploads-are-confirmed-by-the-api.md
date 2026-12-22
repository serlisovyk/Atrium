# An upload is confirmed by the API, one flow for every file

Date: 2026-12-22 · Status: partly superseded by 2026-12-22-file-links-signed-by-the-hour.md

## Context

Decision `s3-file-storage` sends the bytes straight to the storage. The storage enforces the key,
the declared type and the size of a presigned POST, but cannot tell what the bytes are, and an image
keeps the place it was taken at. Avatars, icons and attachments all need the same answer.

## Decision

- Three steps: the API creates a `pending` row and a presigned POST to `tmp/<uuid>`; the browser
  posts the file; the API confirms it: size, signature, then a re-encoded image or a server-side
  copy under the permanent key.
- The confirmation runs in the request, with no queue: the person waits for the file anyway.
- A confirmation claims the row (`claimedAt`, two minutes), so a parallel one gets `409` and a dead
  process blocks a file only until the claim expires. The permanent key follows from the temporary
  one, so a repeat writes the same object and the nightly sweep finds it.
- Every image is re-encoded to WebP; other files are kept byte for byte.
- `files` has no foreign keys: no cascade may drop the only record of an object.
- No MCP tools: a tool call cannot carry the bytes of a file.

## Consequences

- A rejected file leaves neither an object nor a row.
- Files of a deleted project stay in the storage until a task removes them by their rows (for a
  deleted workspace: `file-links-signed-by-the-hour`).
- An image of the largest size costs a few hundred megabytes of memory while it is re-encoded.
- Rejected: an upload through the API (it would carry every byte); a queue (a second state to show
  and nothing to gain); storing images as sent (metadata, and bytes nobody decoded); hashing or
  antivirus of attachments (out of proportion, they are served as downloads).
