# Pagination of the lists that came whole

**Behavior change (API contract and web screens).** Four lists are cut into pages with a maximum
page size (`ai/rules/database.md`, Queries), the project members autocomplete gets a cursor, and the
links of a task are capped. Projects, workspace members and the open tasks of the board are not
touched: they go to a separate task (author's decision, 2026-12-19).

## API

The lists below answer in the shape of the task comments: `page` (from 1, at most 10 000),
`pageSize` (from 1 to the maximum) in the query, and `page`, `pageSize`, `total` beside the items in
the answer. Access, order inside a page and the error envelope do not change.

| Route                                       | Items key | Default size | Maximum |
| ------------------------------------------- | --------- | ------------ | ------- |
| `GET /saved` (`kind` as before)             | `items`   | 50           | 100     |
| `GET /workspaces/:slug/invites`             | `invites` | 50           | 100     |
| `GET /workspaces/:slug/projects/:key/trash` | `tasks`   | 50           | 100     |
| `GET …/tasks/:number/time-entries`          | `entries` | 50           | 100     |

- A page past the end is `200` with an empty list and the real `total`. `page` or `pageSize` that is
  not an integer, below 1 or over its maximum is `400 VALIDATION_FAILED`. A project, task or
  workspace of someone else is `404`, as before; `401` without a token.
- `GET …/projects/:key/members` (the autocomplete) keeps `query` and answers with a cursor:
  `?cursor=` is the `userId` of the last member of the previous page and `pageSize` (1 to 50,
  default 20) replaces the fixed 20. The answer is `{ members, nextCursor }`, `nextCursor` is `null`
  on the last page. A cursor that is not a uuid is `400`; one that names nobody on the project gives
  an empty page.
- **Task links are capped, not paged.** A task holds at most 100 links (`TASK_LINKS_MAX`; a link
  counts for both of its ends). `POST …/tasks/:number/links` that would take the source or the
  target task over the limit is `409` with the code `TASK_LINKS_LIMIT`, nothing is saved. The detail
  of a task and the answer of `POST` keep their shape.

- The trash lists the tasks deleted by themselves, as before; a task that went with its parent stays
  out of it and comes back with the parent. The database marks such a task
  (`tasks.deleted_with_parent`) so that the list can be cut into pages in SQL.

## Web

- «Збережене», the invites of the workspace, the trash of a project and the time entries of a task
  load the next page with a «Показати ще» button under the list, as the comments of a task do; the
  button is hidden on the last page and disabled with a spinner while the next page loads. A failed
  page shows the error of the list with a retry; the pages already loaded stay.
- The sidebar «Обране» asks `kind=project` and walks the pages (100 each) up to `total`, so it still
  shows every favorite project, in the same order.
- The mention list and the assignee picker that read the project members load the next page when the
  list is scrolled to its end.
- Adding a link over the limit shows an error under the link form.
