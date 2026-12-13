# Search and filters of the audit logs

**Goal:** MY-671: the filters of `../specs/2026-12-13-audit-search.md` on both audit routes.

**Decisions:** `audit-events-without-foreign-keys`, `audit-event-details`, `model-owner-services`,
`zod-schemas-in-shared-package`.

## The author's answers (2026-12-13, final)

- `q` is an `ILIKE` without letter case over the name and the email of the actor and of the target and over
  `details::text`; no new column, no full-text search.
- `from` and `to` are days `YYYY-MM-DD` in UTC, both included.
- An index only if `EXPLAIN` on a realistic data set shows it is needed, and a minimal one.

## Choices made in this plan

- **Query schema** (`@atrium/shared`, `audit`): `q`, `type` (a comma list as the task list's filters, parsed by a small
  `listOf` of the audit topic), `actorId`, `from`, `to`; `from` after `to` is a `refine` on `to`, as the sprint dates.
- **One `where` for both routes.** `AuditService.list` builds a Prisma `where` from the scope (`workspaceId` or `null`,
  always) and the filters, so scope, filters, rows and `total` share one condition and the fake Prisma of the e2e tests
  runs it. The scope is the first condition and no filter can replace it.
- **`q` has two sources.** The events have no foreign keys, so the accounts are found through the owner of the model:
  `UsersService.findIdsBySearchTerm` (the `toSearchFilter` of the admin's user search) gives the ids whose name or email
  matches, and the event matches by `actorId` or `targetId` in them. `details::text` is not reachable from Prisma, so a
  parameterised `Prisma.sql` query (`audit.sql.ts`) selects the ids of the events of the scope whose `details::text`
  matches; the event matches by `id` in them. The pattern is `%text%` with `\`, `%` and `_` escaped, passed as a
  parameter, never concatenated.
- **Days:** `from` is `new Date('YYYY-MM-DD')` (UTC midnight) with `gte`; `to` is the next day's midnight with `lt`.
- **Limits:** `AUDIT_SEARCH_MAX_LENGTH` 100 and `AUDIT_FILTER_VALUES_MAX` 50 in `@atrium/shared`.
- **Index:** decided after `EXPLAIN` on a table of about a million events; the existing indexes serve the scope and the
  order. Written in the final report and, if one is added, a migration of its own.
- **Tests:** the filters without `q` and the `q` of accounts run in the e2e suite on the fake Prisma; the `details`
  match is a mocked id list there and the real match is in the integration suite on PostgreSQL, with the escape of `%`
  and `_` and the isolation of another workspace.

## Tasks (commits)

1. `docs:` spec and plan (this commit).
2. `feat:` shared query schema, constants and their spec.
3. `feat:` the filters in `AuditService` and both routes, `UsersService.findIdsBySearchTerm`, OpenAPI, unit, e2e and
   integration tests.
4. `docs:` README, the maps, a decision record.
5. A `feat:` migration only if `EXPLAIN` asks for one.

## Verification

The checks of `AGENTS.md`, the integration suite on an own PostgreSQL, and both routes by curl on an own server:
each filter, a combination, paging after a filter, `400`, `401`, `404`, a member.
