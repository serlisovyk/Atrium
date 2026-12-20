# Database Rules

The schema, its migrations and the Prisma queries. Who may query a model, repositories and
transactions: `ai/rules/architecture/api.md` (Data access). Why Prisma: decision `prisma-orm`.

## Schema and migrations

- The schema changes only through a Prisma migration committed to the repo.
- One migration per change, named by what it does (`create_task_watchers`, `add_task_trash`). A
  migration that is merged is never edited: a mistake is fixed by a new migration.
- A destructive change (a dropped or renamed column or table, a narrower type) goes in steps, each
  its own migration: expand (add the new shape), backfill (copy the data), contract (drop the old
  one once no code reads it).
- A `NOT NULL` column on a table that can hold rows comes with a `DEFAULT` or a backfill: add it
  nullable, fill it, then set `NOT NULL`.
- Every relation names its `onDelete`: `Cascade` for what cannot outlive its parent, `SetNull` for
  an optional reference, `Restrict` or `NoAction` to refuse the delete.
- Every foreign key has an index that starts with its column; every filter or sort of a new query
  has an index that serves it, equality columns first, then the sort.
- A migration runs on an empty database and on one with rows (the sample project of `POST …/projects/sample`
  plus the rows the migration itself needs); after it, `prisma generate`.
- Field groups are separated by a blank line, in this order: data (the id, the required foreign
  keys, then the fields; a calendar day `@db.Date` and a generated `search` column are data, the
  `search` last); the optional references, each scalar with its relation beside it
  (`lastWorkspaceId` beside `lastWorkspace`); the points in time, the nullable ones before
  `createdAt`; the other relations; then the indexes and `@@map`.

## Queries

- No query inside a loop or a `map`: read related rows with a nested `select` or one `in` query,
  write with `createMany` / `updateMany`, or with one `UPDATE … FROM (VALUES …)` for different
  values per row. The exception is a background sweep that must not fail as a whole: it works one
  item per transaction: `stopForgotten` of the task timers.
- Every list is paginated with a maximum page size (`ai/rules/api.md`, Validation). The exceptions
  are a set the API caps on write, with a named constant (`*_PER_PROJECT_MAX` of labels, statuses,
  sprints and task templates, `PROJECT_GUESTS_MAX`, `TASK_LINKS_MAX`, `PROJECTS_PER_WORKSPACE_MAX`,
  `WORKSPACE_MEMBERS_MAX`), and the board, which has its own record
  (`ai/decisions/2026-12-20-board-without-a-page.md`).
- A read has a `select`, never an `include`; a `*_SELECT` constant lists only the fields the
  response or the logic uses.
- Raw SQL lives where `ai/rules/architecture/api.md` puts it and has a test that fails without it.
- Transactions: `ai/rules/architecture/api.md` (Data access).
