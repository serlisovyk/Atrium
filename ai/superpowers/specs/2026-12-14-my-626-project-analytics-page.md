# Project analytics page

Spec for MY-626: the screen «Аналітика» of a project, over the API of MY-624 (summary) and MY-625
(workload by person). Web only: no change to `apps/api`, `packages/shared` or `packages/ui`.

## Entry and address

- The page is `/workspaces/<slug>/projects/<KEY>/analytics`, a sibling of the project settings
  route. The project view switch (board, list, backlog, time) does not change.
- The project header gets an icon button «Аналітика» (a lucide chart icon, a tooltip and an
  `aria-label`) in its tools, before the settings gear. It is a link, shown to every role that can
  open the project, guests included, in an archived project too (the API lets them read the
  numbers).
- The page has its own header: a link back to the project (its name) and the `h1` «Аналітика», like
  the settings page. The tab title is «Аналітика · <KEY> · Atrium», as the settings page has.
- An unknown or malformed key is the not-found page of the project route, as everywhere.

## Period

- A switch «Період» (`SegmentedSwitch`, a `radiogroup`) with three options: 4, 8 and 26 weeks («4
  тижні», «8 тижнів», «26 тижнів»). It is sent as the `weeks` query parameter of the API.
- The default is 8 weeks. The choice is in the address: `?weeks=4` and `?weeks=26`; 8 is the default
  and has no param. Any other value in the address (`?weeks=5`, `?weeks=abc`) is the default. A
  copied link opens the same period.
- A change of the period keeps the numbers on screen until the new ones arrive (no flash of a
  skeleton) and does not scroll the page.
- The time zone sent as `tz` is the one of the browser, as for the burndown and the time report.

## What the screen shows

For a project with at least one task (`tasks.total > 0`), top to bottom:

1. **Cards**, five, each a number with a caption: open tasks (the sum of the categories `backlog`,
   `unstarted` and `started`), overdue (`tasks.overdue`), completed in the last 7 days (the last
   `throughput` entry is the current week, so the card is «Закрито цього тижня»:
   `throughput.at(-1).completed`), average cycle time and logged time (`spentMinutes`, for the whole
   period). The cycle time is `averageMinutes` as a duration, with the median and the number of
   tasks in the caption; `null` is a dash and the caption «Ще немає завершених задач з циклом».
   Durations use the user's units (`formatEstimate`: hours and minutes, the day length of the
   interface language).
2. **Distribution**, two lists: tasks by status category (the five of the API, in its order, zeros
   included) and by priority (the five, in its order). A row is the name, the count and a bar whose
   length is the share of `tasks.total`. The bars are decoration: the numbers are text.
3. **Throughput**: a `BarChart` of `@atrium/ui`, one bar per week of `throughput` (the label is the
   Monday of the week, «1 груд.»), the y axis «Задач», the x axis «Тиждень». It has the hidden table
   and the keyboard tooltip of the chart.
4. **Sprints**, only when the project has sprints on (`sprints` is not `null`): the `VelocityChart`
   of the Backlog view, and the `BurndownChart` of the active sprint under the heading «Burndown:
   <name>», always open (not the collapsible block of the board). Without an active sprint the
   burndown is not shown. The two components read their own endpoints, the same data as `sprints` of
   the summary.
5. **Workload by person**, only for an `owner` and an `admin`: a table with a row per person (name,
   open tasks, estimate of the open tasks, overdue, closed in the period, logged time) and a row
   «Без виконавця» for the tasks nobody has. A person whose account is gone is «Видалений акаунт».
   The table is a focusable scroll region with its first column pinned, like the time report. A
   `member` and a `guest` get no section and **no request**: the endpoint answers them `404`.

Counts are whole numbers as they come; no sums are recomputed on the client except the open tasks
card.

## States

- **Loading** (the summary): a skeleton of the cards and blocks, announced as «Завантаження
  аналітики».
- **Failed** (the summary): `LoadError` with «Не вдалося завантажити аналітику» and a retry. The
  period switch stays.
- **Empty project** (`tasks.total` is 0): the `EmptyState` «Ще немає задач» with a short hint
  instead of the cards, charts and tables; the period switch stays.
- **Workload** loads and fails on its own: its section shows a skeleton, or `LoadError` («Не вдалося
  завантажити навантаження») with its own retry; the rest of the page is not affected.
- The charts of sprints keep the loading, empty and error states they have.
- **Real time**: the analytics are refreshed by the same project events as the task lists (they sit
  under the project's task keys), so a task closed on the board changes the page without a reload.

## Keyboard, width and themes

- Everything works from the keyboard: the link in the header, the switch (arrows), the chart
  tooltips, the scroll region of the workload table (focusable).
- 390 px: the cards are a column, the two distribution lists stack, charts fill the width, the table
  scrolls inside its region and the page has no horizontal scroll. From 48rem the cards are a row of
  wrapping tiles and the distributions sit side by side.
- Colours are tokens of `packages/ui`, both themes; a bar of a distribution is never the only cue
  (the count is text).

## Texts

Every string is in `uk` and `en`: `analytics.*` and `titles.analytics`; the category and priority
names reuse `statuses.options.category.*` and `tasks.options.priority.*`.

## Not in this change

A custom period, a comparison with the previous period, exporting the numbers, a per-person
drill-down, a link from a number to the filtered task list, a cached summary.
