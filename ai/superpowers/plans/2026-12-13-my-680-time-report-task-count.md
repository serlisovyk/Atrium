# Task count per person in the time report

**Goal:** MY-680: the behavior of `../specs/2026-12-13-my-680-time-report-task-count.md`.

**Decisions:** `zod-schemas-in-shared-package`.

## Choices made in this plan

- **No new query.** The report already holds the counted sums per top-level task and author
  (`toRolledSums`, for both the sprint and the period report), so `taskCount` is the number of
  different `taskId` per author in those sums, next to `spentMinutes` in `toTimeReportPeople`. Same
  entries by construction, deleted tasks as for the time.
- **Top-level tasks:** a subtask is rolled into its parent before the count, matching the rows of
  the table.
- **Contract:** `timeReportPersonSchema` gets `taskCount: z.number().int().min(0)`; the OpenAPI
  schema is built from it. The web fixtures that build a person get the field, the column itself is
  MY-681.

## Tasks (commits)

1. `docs:` this plan and the spec.
2. `feat:` `taskCount` in the schema, `toTimeReportPeople` and the web fixtures; unit tests first
   (two entries on one task: 1; two tasks: 2; a subtask joins its parent; nothing outside the
   period, via the e2e), e2e of both endpoints with `taskCount`, isolation tests stay.
3. `docs:` README, the archive indexes.
