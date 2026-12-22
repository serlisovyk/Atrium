# Avatar of an account in the API

**Behavior change (two new endpoints, a new field in answers).** A person sets a confirmed file of
the purpose `avatar` as their picture, and whoever sees the person sees it.

## Endpoints

| Method and path (under `/api/v1`) | Body         | Answer                  |
| --------------------------------- | ------------ | ----------------------- |
| `PUT /account/avatar`             | `{ fileId }` | `200` the account       |
| `DELETE /account/avatar`          | none         | `204`, also without one |

| Status and code               | When                                                     |
| ----------------------------- | -------------------------------------------------------- |
| `400` `VALIDATION_FAILED`     | `fileId` is missing or is not a uuid                     |
| `401` `UNAUTHORIZED`          | no or a bad token                                        |
| `404` `NOT_FOUND`             | no such file of the caller: unknown, foreign or replaced |
| `422` `FILE_PURPOSE_MISMATCH` | a file of another purpose                                |
| `422` `FILE_NOT_CONFIRMED`    | the upload is not confirmed                              |

Setting the current avatar again changes nothing. A replaced or removed file leaves the storage
shortly after the answer; with Redis down the request still succeeds and the night removes it.

A confirmed avatar is a WebP of 256×256, a centred square.

## `avatarUrl`

A link (`string`) or `null` without an avatar; signed as in `2026-12-22-my-552-api-file-links`, so
it lives one to two hours and the same file has the same link within an hour.

- the account and the session: register, login, refresh, `me`, `GET`/`PATCH /account`, `PUT`;
- the admin list of accounts, ban and unban;
- members (list, role change) and project members; guests of a project;
- the author of an invite; the actor of a notification;
- the accounts of both audit logs; the actor, author and assignee in the task feed; the author of a
  comment found by search; who deleted a task in the trash; the author of a time entry; the people
  of the workload and of the time reports;
- the people of the presence event of a project.

Answers that carry only an id of a person (a task, a comment) stay as they are. MCP tools answer no
`avatarUrl`. There is no audit event and no new real-time event: others see a new avatar when their
data loads next, and a presence list shows it after the socket reconnects.

## Nightly sweep

`remove-orphaned-files` also removes the avatar files that no account uses, replaced ones and those
confirmed but never set (older than two days). Its name in the admin panel: "Removal of files that
nothing uses".
