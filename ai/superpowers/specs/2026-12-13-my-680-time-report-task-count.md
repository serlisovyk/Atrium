# Task count per person in the time report

Spec for MY-680: each row of `people` in the time report says on how many tasks the person logged
time. The column on the screen is a later task (MY-681).

## Response

Both endpoints of `../specs/2026-12-12-sprint-time-report.md` (`GET .../sprints/:id/time-report`,
`GET .../time-report`) keep their requests, status codes and access. A row of `people` gets one
field:

- `taskCount`: an integer, 0 or more: the number of different tasks the person has counted time on
  in the report.

`{ userId, name, spentMinutes, taskCount }`; the order of `people` (most time first) does not
change.

## What counts

- The same entries as in `spentMinutes` of that row: the period, the sprint membership by day and
  the running timer rules are not repeated, the count reads the counted sums.
- A task is counted once however many entries the person has on it.
- A subtask counts as its top-level task, as in `tasks` (the rows of the table), so the count never
  exceeds the number of rows of `tasks`.

## Access

Unchanged: `owner` and `admin` see every person; everyone else sees only their own row. A foreign
workspace or project is `404`, as before.
