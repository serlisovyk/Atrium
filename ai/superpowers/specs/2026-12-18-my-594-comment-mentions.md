# Mentions in task comments

Spec for MY-594: a person is called into the discussion of a task with `@name` in a comment and gets
a notification. The autocomplete and the rendering in the web app are MY-597; this is the API and
the shared parser.

## The mention

A mention is written in the markdown of the comment as `@[Olena](user:<uuid>)`: readable as raw
text, keyed by the id (names are not unique and change), shown by the web app with the current name.
The label between the brackets is only what the author saw when they wrote it; the API never reads
it.

The parser is a pure function of `@atrium/shared` (`findMentionedUserIds`, `findMentions`, and
`formatMention` that writes one), the same for the API and the web app:

- Several mentions are found in order; one person mentioned twice is one id.
- The id must be a UUID: `@[Olena](user:123)` is plain text, as is `@[Olena](mailto:...)`.
- A mention inside a fenced code block (` ``` ` or `~~~`), an inline code span or after a backslash
  (`\@[...]`) is not a mention.
- The label is a non-empty text without `]` and without a line break; `formatMention` drops
  brackets, backslashes, backticks and line breaks from a name (an empty name becomes `user`).

## Who is told

Creating or editing a comment finds the ids it mentions and keeps those who may open the project: an
`owner`, an `admin` or a `member` of the workspace, or a guest **of this project**. Everyone else (a
person of another workspace, a guest of another project, an id that is nobody) is ignored without an
error: the comment is saved as written.

| What happened                    | Mentioned people who get `comment_mention`                      |
| -------------------------------- | --------------------------------------------------------------- |
| a comment is created             | every person it mentions, except its author                     |
| a comment is edited              | only those the previous text did not mention, except the author |
| a comment is edited, no new name | nobody                                                          |

- Mentioning yourself makes no notification. A person who is mentioned and also watches the task
  gets **one** notification, the mention: the `task_commented` of that comment skips them. Everyone
  else who watches the task gets `task_commented` as before.
- The notification is about the task (`workspaceId`, `projectId`, `taskId`), its actor is the author
  of the comment and its `data` is `{ "count": 1, "commentId": "…" }`, the latest comment. It
  collapses like the other task notifications: while a person has an **unread** `comment_mention`
  about the same task, the next mention updates it (`count`, `commentId`, actor, time) instead of
  adding a row. The web app shows «вас згадали в `WEB-12`» (the text and the icon are in this task;
  the autocomplete is MY-597).
- It is delivered as the others are: `notification:created` to the personal room of the recipient. A
  task in the trash makes none.

## Watching

A mentioned person who may open the project **watches** the task from then on, as the author of a
comment does, unless they unwatched it by hand: a remembered unwatch (decision
`task-watchers-remember-unwatch`) is not undone by a mention. They still get the mention
notification; later comments and status changes stay unheard until they watch again with
`PUT .../watch`.

## `GET /api/v1/workspaces/:slug/projects/:key/members?query=`

The people who can be mentioned in the project, for the autocomplete: the `owner`, `admin` and
`member` people of the workspace and the guests of this project, sorted by name.

- A token is required (`401` without). Any member of the workspace may call it, a guest of the
  project too; a guest of another project, a project of another workspace and a project that does
  not exist are `404`, the same answer.
- `query` is optional: trimmed, at most 100 characters, matched against the name, case-insensitive
  and as plain text (`%` and `_` are not wildcards). Longer than 100 is `400`. No query: the first
  people by name.
- At most 20 people are returned; the answer has no page.
- Answer `200`: `{ "members": [{ "userId", "name", "email", "role" }] }`, the same fields as an item
  of `GET .../members` without the date of joining. The route of the workspace,
  `GET /api/v1/workspaces/:slug/members`, does not change.
- An archived project can be read (it is a list, not a change).

## Not in this task

The autocomplete and the rendering of a mention in the web app (MY-597), mentions in a task
description or in a document, a limit on the number of mentions in one comment, a setting to mute
mentions (MY-595), e-mail.
