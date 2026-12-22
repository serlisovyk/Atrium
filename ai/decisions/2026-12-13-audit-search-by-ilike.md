# The audit logs are searched with ILIKE, without a search column or an index

Date: 2026-12-13 · Status: accepted

## Context

The workspace log and the account log are paged lists, and a person looks for one event in them (who
deleted a project, when an invite was used). The events keep no foreign keys and their `details` is
a JSON object of strings (`audit-log-append-only-trigger`, `audit-event-details`).

## Decision

- The text filter `searchTerm` is an `ILIKE` without letter case over the name and the email of the
  actor and of the target (the accounts are found through `UsersService`) and over `details::text`.
  The `reason` of a ban is not searched.
- Reading a log is raw parameterised SQL: the ids of a page and the count share one list of
  conditions, and Prisma loads the events by those ids. Prisma cannot express `details::text ILIKE`
  and a list of matching ids can pass the bind-variable limit.
- `%`, `_` and `\` in the text are escaped and the pattern is a parameter, never built into the
  query.
- The days `from` and `to` are `YYYY-MM-DD` in UTC, both included.
- No search column, no full-text search, no trigram index and no new index on the filters: the
  existing indexes serve the scope and the order, and `EXPLAIN` on a table of a million events
  showed a filtered page and a text search fast enough for a log far larger than a real one.

## Consequences

- A quote or a backslash of a detail is matched in its JSON-escaped form.
- A log that grows to millions of events per workspace needs a `pg_trgm` index or the global search
  of the later stage; that would be a new record.
- Rejected: a column of search text (a second copy of personal data in an append-only table), the
  ids of the matches in a Prisma `in` (breaks on a text that matches most of the log).
