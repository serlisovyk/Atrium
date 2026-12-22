# Task list: filters, sorting, search, pages

Spec for MY-521: the list of the tasks of a project answers a filtered, sorted and paged list. The
web table that uses it is a later task (MY-522). Intent is `2026-12-07-tasks-design.md`.

## Route

`GET /api/v1/workspaces/:slug/projects/:key/tasks`, the same route, the same access (anyone who can
open the project, an archived one too). Every query parameter is optional: without any, the answer
is what it was, the whole list by rank. The answer is `{ tasks, total }`; `total` is the number of
tasks that match the filters, whatever the page.

## Query parameters

A parameter with several values is one comma-separated list (`priority=high,urgent`): the values of
one filter are alternatives (any of them), different filters narrow each other (all of them).

| Parameter   | Values                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------- |
| `statusId`  | status ids of the project                                                                |
| `category`  | `backlog`, `unstarted`, `started`, `done`, `canceled`                                    |
| `assignee`  | user ids, `me` (the caller), `none` (unassigned)                                         |
| `labelId`   | label ids of the project: a task with any of them                                        |
| `priority`  | `none`, `low`, `medium`, `high`, `urgent`                                                |
| `deadline`  | `overdue`, `thisWeek`, `none`                                                            |
| `today`     | `YYYY-MM-DD`, the date in the browser; required by `overdue` and `thisWeek`              |
| `search`    | 1 to 100 characters, trimmed                                                             |
| `sort`      | `number`, `title`, `status`, `priority`, `dueDate`, `estimate`, `createdAt`, `updatedAt` |
| `direction` | `asc` (default), `desc`; read only with `sort`                                           |
| `page`      | 1 and up (at most 10 000)                                                                |
| `pageSize`  | 1 to 100, 50 by default; read only with `page`                                           |

- Lists hold at most 50 values; an id that is not a uuid, an unknown enum value, a malformed date or
  a `search` over 100 characters is `400` `VALIDATION_FAILED` with the parameter in `details`
  (`REQUIRED`, `TOO_LONG` or `INVALID`). A status, label or user id that belongs to nothing in the
  project is not an error: it matches no task.
- `status` and `category` both given narrow each other (the task's status is in the list and its
  category is in the list).
- `assignee=me,none` means the caller's tasks and the unassigned ones; a user id is matched as it
  is.
- **Deadline.** "Today" is `today`, never the server's clock. `overdue`: the due date is before
  `today` and the task is not closed (`closedAt` is empty). `thisWeek`: the due date is from the
  Monday to the Sunday (both included) of the week that contains `today`. `none`: no due date.
  Without `today`, `overdue` and `thisWeek` are `400` `VALIDATION_FAILED` with
  `details: { "today": "REQUIRED" }`; `none` alone needs no `today`.
- **Search.** The title contains the string, case-insensitive; `%`, `_` and `\` match themselves,
  not as wildcards. A string that is a number, or the key of this project and a number (`12`,
  `WEB-12`, `web-12`), also finds the task with exactly that number; the key of another project
  finds nothing by number. No full-text search (MY-606).
- **Subtasks** are rows like any task, each with its own key, its `parentId` and the key of its
  parent in `parentKey`, also when the parent is not on the page; a filter treats them like any
  other task. A task without a parent has `parentKey: null`. Every answer that carries a task (list,
  board, one task, create, update, the socket events) has `parentKey`.

## Sorting

- No `sort`: the order of the board, by rank (as before).
- `priority` sorts by weight (`none` < `low` < `medium` < `high` < `urgent`), `status` in the order
  of the board (the position of the status in the project), `title` alphabetically, `number` by task
  number.
- An empty `dueDate` or `estimate` comes last in either direction.
- Equal values keep the order of the task number, ascending, in either direction: the order never
  shifts between two calls.

## Pages

With `page` the answer is that page of the sorted list (`pageSize` rows, 50 by default); a page past
the end is an empty `tasks` with the true `total`. Without `page` the answer is every matching task.

## Errors

`400` for a malformed parameter (above) or path parameter, `401` without a token, `404` for a
missing or foreign workspace or a project the caller may not see (the same answer for all, whatever
the filters).

## Not here

A filter by sprint (stage 15), full-text search (MY-606), sorting by assignee or by labels, an index
(see "Indexes" in the plan).
