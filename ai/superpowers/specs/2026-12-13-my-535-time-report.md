# Time report of a sprint and of a period

Spec for MY-535: the web screen of the two time-report endpoints of MY-534. Web only: no API,
`packages/shared` schema or `packages/ui` change.

## The tab

- The view switch of the project (`radiogroup` «Вигляд проєкту») gets a fourth option, «Час», always
  shown: with sprints switched on or off, in an archived project, for a guest. `?view=time` opens
  it; the tab title is «Час · <project> · Atrium». Choosing another view drops `sprint`, `from` and
  `to` from the address.
- The address holds the whole state:
  `?view=time[&sprint=<id>|none][&from=YYYY-MM-DD&to=YYYY-MM-DD]`. A malformed value is dropped;
  `from` and `to` count only as a valid pair (`from` not after `to`, at most 366 days, the schema of
  the endpoint), else both are dropped.

## What is reported

- With sprints on and at least one active or completed sprint, the report is the sprint report of
  the chosen sprint: `sprint=<id>`, else the active sprint, else the completed one with the highest
  number. `sprint=none`, a project without sprints and a project whose sprints are all planned give
  the period report.
- `from` and `to` in the address make it the period report of the project (every task with time in
  the period), and the sprint select shows «Без спринту (період)». Without them the period is the
  default one.
- The default period: the sprint's dates (the `period` of its report), and for a period report the
  last 30 days up to today, today in the browser's time zone.
- The sprint report is asked with the browser's time zone (`tz`), as the burndown is.

## Controls

- «Спринт» (a select) is shown only when the project has an active or completed sprint: the option
  «Без спринту (період)», then the sprints, the highest number first, each as «<name> · активний» or
  «<name> · завершений». Choosing one sets `sprint` and drops `from` and `to`.
- «З» and «По» are the date fields of `@atrium/ui`. They show the dates of the report (the address,
  or the default). Choosing a date writes both `from` and `to`; the other end is the one shown. A
  start after the end moves the end to the start, an end before the start moves the start to the
  end, and a period over 366 days moves the other end so it fits. Clearing a field goes back to the
  default period (`from` and `to` are dropped).

## The report

- Pending: a skeleton; failed: the error with a retry; both inside the tab, the controls stay.
- «Час по людях»: a table «Учасник», «Витрачено» (a duration as in the task dialog: `1г 30хв`), the
  people most time first, and a last row «Команда» with the team total. An owner and an admin get
  every author, a member and a guest their own row (none when they have no counted time) and the
  team total: the API decides, the screen renders what it gets. An author whose account is gone is
  «Видалений акаунт».
- No counted time (`spentMinutes` is `0`): the table is replaced by the empty state «Ще ніхто не
  записав час». A sprint report still lists the tasks of the sprint under it.
- «Час по задачах»: a table «Задача» (the key and the title, a link that opens the task over the
  report and keeps the address), «Оцінка», «Витрачено», «Різниця», in the order of the response, and
  a last row «Разом» with the estimate and the time totals. A task without an estimate shows «—» in
  «Оцінка» and «Різниця». The difference is `+30хв` with a warning icon and the hidden word
  «Перевитрата» when over the estimate, `−10хв` when under, `0хв` when equal: an overrun is never
  told by colour alone.
- No rows, no table: a period without time shows only the empty state.
- 390 px: each table scrolls horizontally in its own region (focusable, named, so the keyboard
  scrolls it) and the first column stays pinned; the filters wrap, the page itself does not scroll
  sideways. The view switch of the project shrinks with the screen and below 30rem drops its icons,
  so four options fit.
- The data refreshes with the task events and the time mutations of the project (the query is under
  the tasks of the project) and when the window regains focus; there is no live event of its own.

## Not in this change

A per-person count of tasks (the report has none: it needs an API field), an export, the report
across projects, a live event for another person's entries, a chart.
