# A file is read by a link signed by the hour, and removed by a job

Date: 2026-12-22 · Status: accepted

## Context

The bucket is private and the database holds file ids (`s3-file-storage`). A page shows the same
avatars and images again and again, and an image of a text must stay readable while the page is
open. The files of a deleted owner must leave the storage, which no transaction of the database
covers.

## Decision

- The API answers a presigned `GET` link after an access check, as of the start of the current hour
  and for two hours: the same file has the same link within an hour, so the browser caches it, and a
  new link works for at least one hour. The answer carries `expiresAt`, and a client asks again
  before it.
- The storage serves the stored type; an image inline, any other file as a download under its name.
- Objects are removed by a BullMQ job queued after the commit of the deletion, never in the request.
  A nightly sweep over the files whose owner is gone is the safety net of a lost or failed job.
- A row is removed only after its objects.

This replaces the point of `uploads-are-confirmed-by-the-api` that the files of a deleted workspace
stay in the storage.

## Consequences

- A link is a bearer secret for up to two hours: whoever has it reads the file, also after losing
  access to the workspace.
- A queued removal can be lost when Redis is down; the files then stay until the night.
- Rejected: a link signed at each request (no browser cache); a long-lived or public link (nothing
  revokes it); reading files through the API (it would carry every byte); removal inside the request
  (slow, and it fails the deletion with the storage down).
