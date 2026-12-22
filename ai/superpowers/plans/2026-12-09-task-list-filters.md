# Task list: filters, sorting, search, pages

**Goal:** MY-521: `GET .../tasks` takes filters, a sort and pages. Behavior is in
`../specs/2026-12-09-task-list-filters.md`.

**Decisions:** `zod-schemas-in-shared-package`, `rest-and-openapi`, `statuses-with-categories`,
`task-labels`, `prisma-orm`; no new record: nothing here is a durable choice beyond the spec.

## Author's answers (issue, 2026-12-09)

1. The same route, every parameter optional. No `page`: the whole filtered list (the web relies on
   it); with `page`: one page; `total` always present. No separate endpoint for the table.
2. `today=YYYY-MM-DD` from the client; required by "overdue" and "this week", else `400`.
3. "This week" is Monday to Sunday of the week that contains `today`.
4. No index up front; `EXPLAIN` on about 5000 tasks of one project below; an index only if the
   planner uses it.
5. Search: title contains, case-insensitive; `WEB-12` or `12` finds that exact number. No full-text
   (MY-606).
6. Priority sorts by weight, status in board order, empty deadline and estimate last in both
   directions, ties by number.
7. Page size 50 by default, 100 at most.
8. Several values of one filter: a comma-separated list in one parameter.

## Choices made in this plan

- **Response** is `{ tasks, total }`; the client knows the `page` and `pageSize` it asked for, so
  they are not echoed. The board and the single-task answers are unchanged.
- **No `sort`** keeps today's rank order, so the board-like callers (`use-task-dialog`, subtasks,
  delete status) see no change. `direction` and `pageSize` without `sort` / `page` are ignored, not
  errors: the web builds one query object for the table.
- **"Overdue" excludes closed tasks**: a finished task with a past due date is not late. This is the
  one reading beyond the author's words; the spec says it.
- **Priority by weight** needs no mapping: the Postgres enum `task_priority` sorts in declaration
  order (`none` first, `urgent` last). **Status order** sorts by the rank of the status
  (`COLLATE "C"`).
- **Nulls last** with Prisma's `{ sort, nulls: 'last' }` on `dueDate` and `estimateMinutes`.
- **Where and order are built by pure functions** (`toTaskListWhere`, `toTaskListOrder`,
  `parseTaskSearch`, `weekOf`) in `tasks-list.utils.ts`, unit-tested without a database; the service
  runs one `findMany` with `skip` / `take` and one `count` in a `Promise.all`, like the comments.
- **Schema**: `tasksQuerySchema` in `packages/shared` (file `task-list.schemas.ts`), lists as
  `z.string().transform(split).pipe(z.array(item).max(50))` so the OpenAPI document shows the string
  a client sends and the web can parse a URL with the same schema (MY-522). The `today` rule is a
  `superRefine` that reports `today` as missing (`REQUIRED`).
- **Fake Prisma** (e2e) learns what the new queries use: `AND`, `contains` with `mode`,
  `{ sort, nulls }`, a relation in `orderBy`, the order of the priority enum, and that a comparison
  with an empty date matches nothing (as in SQL). Filter semantics are also run on real PostgreSQL
  in one integration spec.
- **Subtasks** are rows of the same table, listed like any task. Every task also carries `parentKey`
  (`null` without a parent), built next to `key` from the number of the parent, which `TASK_SELECT`
  reads through the relation: no query per row, and a subtask on a page without its parent still
  shows the key of the parent. It reaches the board, the single task, create, update and the socket
  events, which share `toTask`; the web gets it only in its test factory and stub.
- **Left out:** sorting by assignee and by labels (a relation sort cannot put nulls last in Prisma,
  and no column of the table is promised), a sprint filter (stage 15), full-text search (MY-606).

## Indexes

`EXPLAIN (ANALYZE)` of the queries Prisma sends (PostgreSQL 16, one project of 5005 tasks, then the
same with 20 000 more tasks of another project in the table):

- Alone in the table the planner reads the whole project with a sequential scan, which is all the
  data: 1 to 7 ms for every query below.
- With 25 000 tasks in the table every query narrows to its project through the existing unique
  index on `(project_id, number)` (a bitmap scan of 5005 rows), then filters and sorts in memory:
  the status sort with a category and a title search 16 ms, the board order of all 5005 tasks 3 ms,
  a label filter sorted by priority 2 ms, a search by title or number 7 ms.
- The assignee filter uses the existing `tasks_assignee_id_idx` (142 of 1669 rows left after it):
  "mine, high, overdue, by deadline" 0.8 ms; its `count` 0.6 ms.
- No query reads a status, a deadline or a priority index, and none is slow: no index and no
  migration are added. The cost grows with the size of one project, not with the table; revisit with
  real data.

## Changes

- `packages/shared`: constants and schemas of the task list (query, `total` in
  `tasksResponseSchema`), types, `parentKey` in `taskSchema`.
- `apps/api`: `tasks` (controller takes the query, service filters, sorts and pages, utils,
  swagger); fake Prisma.
- `apps/web`: only what keeps it compiling: `total` and `parentKey` in the task factory and stub of
  the tests.
- Docs: `README.md` (the endpoint line), `ai/map/packages.md` if a topic line needs the new schema.

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` the list takes filters, a sort, a search and pages: shared schema and constants, utils,
   service, controller and swagger, the fake Prisma; unit tests of the utils and the schema, e2e per
   filter and combined, search, sort, ties, pages, validation, 401, isolation; the web stub gets
   `total`.
3. `test:` an integration spec of the same on PostgreSQL (filters and order that only a real
   database proves).
4. `docs:` README and maps.

## Verification

The commands of `AGENTS.md`, then the endpoint by curl on a private server and database: each filter
alone and combined, search by key, sorting, pages, and the errors (`400`, `401`, `404`, another
workspace's project).
