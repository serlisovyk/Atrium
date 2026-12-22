# Icons of a workspace and a project in the API

**Behavior change (four new endpoints, a new field in answers).** A workspace and a project can have
a picture of their own.

## Endpoints

| Method and path (under `/api/v1/workspaces/:slug`) | Body         | Answer                  |
| -------------------------------------------------- | ------------ | ----------------------- |
| `PUT /icon`                                        | `{ fileId }` | `200` the workspace     |
| `DELETE /icon`                                     | none         | `204`, also without one |
| `PUT /projects/:key/icon`                          | `{ fileId }` | `200` the project       |
| `DELETE /projects/:key/icon`                       | none         | `204`, also without one |

| Status and code               | When                                                             |
| ----------------------------- | ---------------------------------------------------------------- |
| `400` `VALIDATION_FAILED`     | `fileId` is missing or not a uuid; the key is malformed          |
| `401` `UNAUTHORIZED`          | no or a bad token                                                |
| `403` `FORBIDDEN`             | a member or a guest: only an owner or an admin                   |
| `404` `NOT_FOUND`             | no such workspace or project; no such file of the caller in this |
|                               | workspace: unknown, foreign or replaced                          |
| `409` `PROJECT_ARCHIVED`      | the project is archived; it keeps its icon                       |
| `409` `CONFLICT`              | the file is the icon of another project                          |
| `422` `FILE_PURPOSE_MISMATCH` | not `workspace_icon` for a workspace, `project_icon` for project |
| `422` `FILE_NOT_CONFIRMED`    | the upload is not confirmed                                      |

Setting the current icon again changes nothing. A replaced or removed file leaves the storage
shortly after the answer; with Redis down the request still succeeds and the night removes it. A
confirmed icon is a WebP of 256×256, a centred square, a smaller picture enlarged.

## `iconUrl`

A link (`string`) or `null`, signed as in `2026-12-22-my-552-api-file-links`. It is a part of the
workspace and of the project wherever either is answered as an object, the socket events of a
project and the projects found by search included (the table in the plan). MCP tools answer none and
no tool sets an icon.

## Audit and events

A change writes `workspace_renamed` or `project_renamed` with `from` and `to` equal to the name and
`icon`: `set` or `removed`. A project change sends `project:updated`. A workspace change sends no
socket event, as its rename does not.

## Removal

Removing a project or a workspace removes its icon file. The nightly sweep removes the icon files
that nothing uses, those confirmed but never set included (older than two days).
