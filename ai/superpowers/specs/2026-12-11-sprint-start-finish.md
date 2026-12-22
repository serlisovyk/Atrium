# Starting and completing a sprint, the sprint board

Spec for MY-527: the web side of the sprint life cycle (`2026-12-11-sprints.md` is the API,
`2026-12-11-sprint-planning.md` the planning screens). No change to `apps/api` or `packages/shared`.

## Start

- In the «Беклог» view a planned sprint block gets a «Почати спринт» button next to «Змінити» and
  «Видалити» (owner, admin and member, outside an archive).
- While another sprint is active the button is `aria-disabled` (it stays focusable and does nothing)
  and a muted line under the block header says «Спершу завершіть активний спринт» (the button is
  `aria-describedby` that line).
- The button opens a dialog «Почати спринт» with the sprint goal, the start date and the end date.
  The start date is filled with the sprint's date, else today (browser date); the end date and goal
  with the sprint's. The submit sends the changed fields (`PATCH`, only when something differs) and
  then `POST .../start`. An end before the start is the field error under the end date, as in the
  sprint form. After it the dialog closes and the block shows the «Активний» badge.
- A failed start (another member started a sprint meanwhile, a network error) shows the general form
  error in the dialog. A failed request refetches nothing: the `sprint:updated` event of the other
  member's start refreshes the block.

## Sprint board

Only while the project has sprints switched on (else the board is as before).

- The board header has a switch «Спринт n» / «Весь проєкт» (`SegmentedSwitch`), shown while a sprint
  is active. The choice lives in the address: no `sprint` param is the active sprint (the default),
  `sprint=all` is the whole project; opening such an address shows the choice checked. Changing the
  project view (board, list, backlog) drops the `sprint` param, so the list filter and the board
  scope never leak into each other.
- The board reads `GET .../board` with `sprint=all` for the whole project and with no param
  otherwise (the API answers the active sprint's tasks when there is one).
- With the sprint chosen the header shows the sprint: its name, its dates and goal when set, the
  points «Зроблено X з Y поінтів» (X: the points of the top-level tasks of the board whose status is
  done; Y: `startPoints`), and a «Завершити спринт» button (owner, admin and member, outside an
  archive). With «Весь проєкт» chosen only the switch is shown.
- **No active sprint** (default scope, or `sprint=all` with no active sprint): a hint «Немає
  активного спринту. Почніть його в беклозі» with a link «До беклогу» (the backlog view), and below
  it the board of the whole project, which is what the API answers then. No switch.
- The cards, the columns and dragging are unchanged: a card moved on the sprint board keeps its
  sprint.

## Complete

- «Завершити спринт» (the board header and the active block of the backlog) opens a dialog
  «Завершити спринт»: the count of unfinished tasks of the sprint (status category backlog,
  unstarted or started; subtasks count, as the API moves them), «Задач, що не завершені: N».
  - With N > 0 a select «Куди перенести» offers «Беклог» (default) and every planned sprint by
    number; with N = 0 there is no select and the text says «Усі задачі завершено».
  - The submit «Завершити» sends `POST .../complete` with `moveTo` (`null` for the backlog).
- After it the dialog closes and the page is the backlog view of the project (from the board the
  address changes to `?view=backlog`; on the backlog it stays), where the unfinished tasks sit in
  the chosen sprint or the backlog.
- A failed complete shows the general form error in the dialog.

## Realtime

- `sprint:created`, `sprint:updated` and `sprint:deleted` refresh the sprints (as before) and now
  the board too, so a start by another member turns the default board into the sprint board and the
  backlog shows the badge; a complete also sends `project:resync`, which refreshes every task query.

## Not in this change

Velocity and burndown, the sprint report, a sprint filter other than the two scopes on the board,
editing an active sprint, reopening a completed sprint, the sprint of the board in the create-task
dialog.
