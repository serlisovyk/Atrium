# Search over comments

Spec for MY-608: the search of `2026-12-15-my-606-search-api.md` finds comments of tasks too, and
the palette of `2026-12-16-my-609-search-palette.md` shows them as a third group that leads to the
comment in the task.

## The endpoint

`GET /api/v1/workspaces/:slug/search?q=&limit=` answers `{ tasks, projects, comments }`. The query,
the limit, the roles, the `400`, `401` and `404` are those of the task search; `limit` applies to
`comments` on its own too.

A comment matches when every word of `q` starts a word of its body (the same words and the same
beginning match as for a description). There is no typo search on comments. A `q` that is a task key
finds no comment by the key.

## Who sees a comment

The access of tasks: the owner, an admin and a member find comments of every project of the
workspace, a guest only of the projects they are added to. A comment of a task in the trash is never
found, and neither is one of a project the caller may not see; the access is part of the query.
Comments have no soft delete: a deleted comment is gone.

## Order

Comments of projects that are not archived first, archived ones at the end; inside, the better match
(text rank), then the newer comment.

## Items

A comment:
`{ id, author, createdAt, task: { number, key, title }, project: { key, name }, isArchived, fragment }`.

- `author` is `{ id, name }` as in the feed, `null` when the account is gone.
- `fragment` is the piece of the body around the found words, as `{ text, isMatch }` pieces (plain
  text, never HTML), cut the same way as the fragment of a task.
- `isArchived` is the state of the project.

## The palette

- A group «Коментарі» (en: «Comments»), after «Задачі» and «Проєкти», only when it has rows.
- A row: a message icon, the key of the task, the fragment with the found words marked
  (`Highlight`), then «Author name · Task title» (a gone author is «Видалений користувач», en:
  «Deleted user», as in the feed; an archived project adds «Архів»).
- `Enter` or a click opens the task dialog at `projects/<KEY>/tasks/<n>#comment-<id>` and closes the
  palette.

## The comment in the feed

- The task dialog reads the address hash. With `#comment-<id>` it scrolls that comment of the feed
  into view and marks it with the row highlight that fades out by itself; the focus stays where the
  dialog puts it.
- A comment that is not in the loaded part of the feed is looked for by loading older pages one
  after another until it is found or the feed ends. A hash that names no comment of the task does
  nothing.
- Another comment hash in the same dialog moves to that comment.

## Not in this task

Typo search on comments, a search over the text of events of the feed, a link to a comment from
anywhere but the palette, the page of results.
