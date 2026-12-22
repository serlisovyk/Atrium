# Search on PostgreSQL full-text search and `pg_trgm`, no search service

Date: 2026-12-15 · Status: accepted

## Context

A task could be found only by opening its project and scrolling the board. The search over tasks and
projects of a workspace (`GET /api/v1/workspaces/:slug/search`) needs words in Ukrainian and
English, a typo in a title and a task key (`WEB-12`), and it must show a person only what the access
rules let them see.

## Decision

- The search is PostgreSQL itself: full-text search with the `simple` configuration plus the
  `pg_trgm` extension, in the database the data already lives in. No search service.
- `tasks.search` is a generated, stored `tsvector` (`to_tsvector('simple', title)` weighted A, the
  description B) with a GIN index, and `task_comments.search` is the same over the body of a
  comment; GIN `gin_trgm_ops` indexes on `tasks.title` and `projects.name` serve typos and a part of
  a name. The migration is hand-written SQL, and the Prisma schema declares the column as
  `Unsupported("tsvector")` with its index definitions, so that the schema and the database agree.
- `simple`, because PostgreSQL ships no Ukrainian dictionary: it lowercases and splits words without
  stemming, so one configuration serves both languages. Words are matched by their beginning
  (`word:*`), which stands in for stemming.
- `tracker/search` is a read-only leaf with its own repository over `task`, `project` and `status`,
  as `repository-per-model-access-leaf`: one ranked query joins them and cannot go through the owner
  services. It never writes.
- The access rule and `deleted_at IS NULL` are conditions of the SQL itself, parameterised; the
  visibility condition of a project lives in the `projects/access` leaf beside the Prisma one.

## Consequences

- A task is found only by the beginning of a word, never by its middle or another grammatical form
  of the word the text does not start with; the typo search on titles softens that, descriptions get
  no typo search.
- A write to a task updates the generated column and the three indexes: a little more work per
  write, none in code.
- Rejected: ClickHouse (a store for analytics, not for searching text, and a second copy of the
  data); Meilisearch, Typesense and Elasticsearch (one more service to run and keep in sync, and the
  access rules would have to be copied into it); `ILIKE` without an index (`audit-search-by-ilike`
  fits a log, not a table that grows with every task).
