# Task count column in the time report

**Goal:** MY-681: the behavior of `../specs/2026-12-14-my-681-time-report-task-count.md`.

**Decisions:** none touched.

## Choices made in this plan

- **Team count from `tasks`.** `TimeReportContent` already holds `tasks`; the team count is the rows
  with `spentMinutes > 0`, computed there and passed to `TimeReportPeople` next to `spentMinutes`.
  Rows of `tasks` are the top-level tasks, as the person counts are, and their time is the team's
  whatever the viewer's role.
- **No new component or util:** one more `th` and `td` in `TimeReportPeople`; the existing table
  styles already align and pin the columns.
- **Locales:** `timeReport.people.tasks` in `uk` and `en`.

## Tasks (commits)

1. `docs:` this plan and the spec.
2. `feat:` the column; tests first in `time-report.spec.tsx` (the count of each person, the team
   count, the member sees only their row and the team count), fixtures stay as they are.
3. `docs:` the views map, README, the archive indexes.
