# Search and filters of the audit logs

**Goal:** MY-671: the filters of `../specs/2026-12-13-audit-search.md` on both audit routes.

**Decisions:** `audit-events-without-foreign-keys`, `audit-event-details`, `model-owner-services`,
`zod-schemas-in-shared-package`.

## The author's answers (2026-12-13, final)

- `q` is an `ILIKE` without letter case over the name and the email of the actor and of the target
  and over `details::text`; no new column, no full-text search.
- `from` and `to` are days `YYYY-MM-DD` in UTC, both included.
- An index only if `EXPLAIN` on a realistic data set shows it is needed, and a minimal one.

## Choices made in this plan

- **Query schema** (`@atrium/shared`, `audit`): `q`, `type` (a comma list as the task list's
  filters, parsed by a small `listOf` of the audit topic), `actorId`, `from`, `to`; `from` after
  `to` is a `refine` on `to`, as the sprint dates.
- **One raw read for both routes.** `AuditService.list` builds one list of SQL conditions from the
  scope (`workspace_id` or `IS NULL`, always the first) and the filters, and runs two parameterised
  `Prisma.sql` queries with it: the ids of the page (newest first, ties by id) and the count. Prisma
  then loads the events by those ids, still inside the scope. Prisma cannot express
  `details::text ILIKE`, and handing it the ids of the matches as an `in` list breaks when a text
  matches most of a large log (bind-variable limit), so the filters are not split between Prisma and
  SQL.
- **`q`:** the accounts are found through the owner of the model, `UsersService.findIdsBySearchTerm`
  (the `toSearchFilter` of the admin's user search), passed as one `uuid[]` parameter; the event
  matches when its actor or target is among them or its `details::text` matches `%text%` with `\`,
  `%` and `_` escaped, a parameter, never concatenated.
- **Days:** `from` is `new Date('YYYY-MM-DD')` (UTC midnight) as `created_at >=`; `to` is the next
  day's midnight as `created_at <`.
- **Limits:** `AUDIT_SEARCH_MAX_LENGTH` 100 and `AUDIT_FILTER_VALUES_MAX` 50 in `@atrium/shared`.
- **Index:** none. `EXPLAIN ANALYZE` on 1 000 000 events (a workspace of 300 000, accounts 100 000):
  the existing indexes serve the scope and the order (a page 0.07 ms); a filtered page 20 to 70 ms,
  a count with the text about 150 ms, an unfiltered count 230 ms (as before); the text cannot use a
  btree and a trigram index is a new extension, which the author's answer excludes. Recorded in the
  decision `audit-search-by-ilike`.
- **Tests:** the SQL builder in unit tests (text and parameters); the e2e suite on the fake Prisma
  checks the parameters of both queries, the validation, the access and that nothing outside the
  scope is answered; every filter and their combination, the escape of `%` and `_`, the order, the
  paging after a filter and the isolation run against PostgreSQL in the integration suite, where the
  real SQL runs.

## Tasks (commits)

1. `docs:` spec and plan (this commit).
2. `feat:` shared query schema, constants and their spec.
3. `feat:` the filters in `AuditService` and both routes, `UsersService.findIdsBySearchTerm`,
   OpenAPI, unit, e2e and integration tests.
4. `docs:` README, the map, a decision record, the indexes of the archive.

## Verification

The checks of `AGENTS.md`, the integration suite on an own PostgreSQL, and both routes by curl on an
own server: each filter, a combination, paging after a filter, `400`, `401`, `404`, a member.
