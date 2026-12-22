# Files live in an S3-compatible storage, addressed by keys

Date: 2026-12-22 · Status: accepted

## Context

Avatars, attachments and backup copies need a place for files. They do not belong in PostgreSQL, and
a disk of one server ties the API to that machine.

## Decision

- Every file lives in an S3-compatible storage, AWS S3 in production; there is no second place.
- The browser uploads straight to the storage by a presigned URL, and the server checks the file in
  any case (`uploads-are-confirmed-by-the-api`).
- The database and texts hold a key or a file id, never a ready URL, so a CDN can come later without
  rewriting data. Keys are immutable: a uuid in the name, an object is never overwritten.
- Unconfirmed files are `tmp/<uuid>`, expired by a lifecycle rule after a day; permanent ones live
  under `users/…` and `workspaces/<workspace id>/…`. Only the server builds a key; a client's file
  name never gets into it.
- The bucket, its CORS and its lifecycle are set up outside the API, which has no right to them.
- The health check does not ask the storage: the API serves everything but files without it
  (`health-checks-database-and-redis`).
- Development and CI run SeaweedFS (`weed mini`), its version pinned.

## Consequences

- The API does not start without the storage variables, but starts with the storage down.
- The bucket takes uploads of the web origin; the API itself still sends no CORS header
  (`one-origin-behind-a-proxy`).
- SeaweedFS over the others: Apache-2.0, a maintained official image, the bucket from env, a
  presigned POST with `content-length-range`, bucket CORS and expiry by prefix all behaved as on S3.
  Its price is a large image and a release every week or so.
- Rejected: MinIO (archived, no free images); LocalStack (asks for an account); Garage (AGPL, a
  config file, Node's `fetch` gets no answer to a refused large body); RustFS (young, a past
  advisory of an unchecked POST policy); files in PostgreSQL or on the disk of the server.
