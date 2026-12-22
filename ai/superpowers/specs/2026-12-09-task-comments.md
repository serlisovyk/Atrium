# Task comments

Spec for MY-516: a task has comments in markdown that the API stores, lists, edits and deletes, and
sends to the project room. No web UI yet (a later issue). Intent is `2026-12-07-tasks-design.md`
("Comments, labels and history"); the room and the envelope are `2026-12-09-realtime-events.md`.

## The comment

- `id`, `taskId`, `authorId`, `body` (markdown, 1 to 10 000 characters after trimming), `createdAt`
  and `editedAt` (`null` until the text is changed: the "edited" mark).
- `authorId` is a plain `uuid` with no foreign key, like `actorId` of a task event: deleting an
  account leaves its comments, and the web shows the name from the members when it still has it.
- Deleting the task, its project or its workspace deletes its comments.

## Endpoints

All under `/api/v1/workspaces/:slug/projects/:key/tasks/:number/comments`, any workspace role.

| Method and path | What                                 | Who                                 | Success        |
| --------------- | ------------------------------------ | ----------------------------------- | -------------- |
| `GET`           | the comments, oldest first, by pages | whoever can open the project        | `200`          |
| `POST`          | add a comment `{ body }`             | whoever can open the project        | `201`, comment |
| `PATCH /:id`    | change the text `{ body }`           | the author only                     | `200`, comment |
| `DELETE /:id`   | delete it for good                   | the author; owner and admin any one | `204`, no body |

- The list takes `page` (from 1) and `pageSize` (default 50, at most 100) and answers
  `{ comments, total, page, pageSize }`, ordered by creation time then id; a page past the end is
  empty. An archived project is still readable.
- A guest comments, edits and deletes their own comments in the projects they were added to; any
  other project is `404`.
- A write into an archived project is `409` `PROJECT_ARCHIVED`.
- A missing workspace, a foreign workspace, a project the caller may not see, an unknown task number
  and a comment that is not on this task are the same `404`.
- Editing or deleting a comment the caller may not touch (not the author, and not owner or admin for
  a delete) is `403` `FORBIDDEN`; the owner and the admin cannot edit someone else's text.
- A `PATCH` with the same text changes nothing: no `editedAt`, no event, `200` with the comment as
  it is.
- Validation: an empty or whitespace-only `body`, a `body` over 10 000 characters, a malformed
  `commentId` or a `page` outside its range is `400` `VALIDATION_FAILED`.

## Events

To the room of the project, after the commit, with `originId` like every event. `comment` is the
entity the REST response returns.

| Event             | Sent after | Data                               |
| ----------------- | ---------- | ---------------------------------- |
| `comment:created` | `POST`     | `projectId`, `taskId`, `comment`   |
| `comment:updated` | `PATCH`    | `projectId`, `taskId`, `comment`   |
| `comment:deleted` | `DELETE`   | `projectId`, `taskId`, `commentId` |

A comment deleted with its task sends nothing of its own: `task:deleted` covers it.

## Not in this change

Comments in the task history or the activity timeline, counts of comments on a task, notifications
and mentions, replies and reactions, the web UI, rendering of the markdown (one renderer in the web
app).
