# Task count column in the time report

Spec for MY-681: the screen shows the `taskCount` that MY-680 added to a row of `people`. Web only:
no API, `packages/shared` or `packages/ui` change. It extends «Час по людях» of
`2026-12-13-my-535-time-report.md`.

## The table

- «Час по людях» gets a column «Задач» after «Витрачено»: for each person, their `taskCount` (a
  plain integer).
- The last row «Команда» shows in «Задач» the number of different tasks of the report that have
  counted time: the rows of «Час по задачах» whose time is above zero. It is read from `tasks`, not
  summed from `people`: a person's count would count a task twice when two people worked on it, and
  a member sees only their own row.
- A member and a guest see only their own row and the team count; the API decides the rows, the
  screen renders them.
- The numbers sit at the end of the cell like the durations. The empty state (no counted time) is
  unchanged: no table.
- 390 px: the table still scrolls horizontally in its region and the first column stays pinned.

## Not in this change

A link or a list of the tasks behind a count, a count per task, a change of the API.
