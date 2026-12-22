# Links for reading files and removal with a workspace

**Behavior change (a new endpoint, a new nightly job).** The bucket is private: a file is read by a
presigned `GET` link the API signs after an access check. Deleting a workspace removes the objects
of its files.

## Endpoint

`POST /api/v1/workspaces/:slug/files/links`, for owner, admin and member.

Body: `{ ids }`, 1 to 100 uuids. A repeated id is answered once.

Answer `200`: `{ links: [{ id, url, expiresAt }] }`, in no particular order. Only the `ready` files
of this workspace are in it: an id that is unknown, pending, of another workspace or of an account
is absent, so nothing tells whether it exists.

| Status | When                                                              |
| ------ | ----------------------------------------------------------------- |
| `400`  | `ids` is missing, empty, longer than 100 or holds a non-uuid      |
| `401`  | no or a bad token                                                 |
| `403`  | a guest: the role is not allowed, as on every route of the upload |
| `404`  | no such workspace for the caller                                  |

## The link

- It is signed as of the start of the current hour and lives two hours from then, so the same file
  gets the same link within an hour and the browser can cache an image. A new link therefore works
  for one to two hours. `expiresAt` is the moment it stops; a client asks again before it.
- The storage answers with the stored type of the file. An image comes `inline`; every other file
  comes as `attachment` with its original name (`filename*` in UTF-8, an ASCII `filename` beside
  it). The answer carries `Cache-Control: private, max-age=3600, immutable`.

## Deleting a workspace

The request answers as before. After the commit a job is queued that removes the objects of every
file of the workspace and then the rows. A failed job is retried. When Redis is down the deletion
still succeeds: the files stay until the nightly sweep.

## Nightly sweep

The job `remove-orphaned-files` (03:00 UTC, in the admin list of jobs, "Removal of files of deleted
workspaces" in both locales) removes the objects and rows of the files whose workspace no longer
exists. `maintenance:run` runs it too. Its result counts `files`.
