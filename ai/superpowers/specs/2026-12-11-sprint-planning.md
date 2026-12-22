# Points, backlog and sprint planning in the web app

Spec for MY-526: the web side of story points and sprints (`2026-12-11-sprints.md` is the API).
Starting and completing a sprint and the sprint board are the next task. No change to `apps/api` or
`packages/shared`.

Author's answer (issue, 2026-12-11): tasks move between the backlog and the sprints by a «Перенести
в…» menu on the task row, usable from the keyboard; no drag-and-drop.

## Settings

- The project settings have a section «Спринти» for an owner and an admin: a hint and one button,
  «Увімкнути спринти» or «Вимкнути спринти», which sends `PATCH` with `sprintsEnabled`. A member and
  a guest do not see it.
- Switching off hides everything below that is marked «with sprints»; the sprints and the sprint of
  every task stay on the server, so switching on again brings them back.

## Points

- The task dialog has a «Поінти» select: «Без поінтів», 1, 2, 3, 5, 8, 13. A subtask shows no such
  field. Saved with the other fields of the form; a guest sees it disabled, like the others.
- The board card shows the points of a task that has them, next to the priority and the due date (a
  number with an icon; the label is hidden for assistive-technology-only when the card is narrow,
  like the other meta).
- The list has a «Поінти» column and the card of the narrow layout shows the points too. The column
  is not sortable and there is no filter by points: the API has neither.
- The history of a task shows «змінено поінти: 3 → 5», «встановлено поінти: 5», «знято поінти».

## Sprint of a task, in the dialog and the list

Only with sprints switched on, and only for a top-level task (a subtask follows its parent, so it
shows nothing).

- The dialog has a «Спринт» select: «Беклог», then the planned and the active sprints by number; a
  task that sits in a completed sprint shows that sprint too, so the select never looks empty.
- The list has a «Спринт» column (the name, empty for the backlog) and a «Спринт» filter, a
  multi-select of «Беклог», «Активний спринт» and every sprint of the project. It is the search
  param `sprint` (comma-separated `none`, `active` or sprint ids; the API `sprint` filter), kept in
  the address with the other filters and cleared by «Скинути фільтри». The narrow cards show the
  sprint too.
- The history shows «задачу перенесено в спринт «Sprint 2»», «задачу повернуто до беклогу» and, when
  the sprint is deleted, the name reads «Видалений спринт».

## The backlog view

- `?view=backlog` of the project page, a third option of the view switch «Беклог» that exists only
  while sprints are switched on. An address with `view=backlog` of a project without sprints shows
  the board. Opening a task keeps the view, as for the list; the header, the presence and the create
  button stay.
- The view is a column of blocks: one per active or planned sprint by number, then «Беклог». A
  completed sprint has no block.
  - A sprint block: the name, a state badge «Активний» for the active one, the dates when set, the
    goal when set, the number of tasks and the sum of their points («12 поінтів»), the tasks. A
    planned sprint of a project that may be edited also has «Змінити» and «Видалити» buttons.
  - The «Беклог» block: the open tasks (status category backlog, unstarted or started) of the
    project that are in no sprint, with their count and the sum of their points. A done or canceled
    task outside a sprint is not listed.
  - Only top-level tasks are listed; a subtask is not a row of its own and has no points.
  - A task row: the key, the title (a link that opens the dialog), the status, the assignee, the
    points («—» when none) and the «Перенести в…» menu.
  - A block without tasks says «У спринті поки немає задач» or «Беклог порожній».
- The sum of a block is the sum of the points of its listed tasks and updates as soon as a task is
  moved, because the tasks are refetched.
- **«Перенести в…»**: a menu button on the row (accessible name «Перенести WEB-3 в…», the key of the
  task). It opens a menu of «Беклог» and every planned or active sprint; the place the task is in is
  checked. Enter or Space opens it, the arrows move, Enter chooses, Escape closes. Choosing sends
  `PATCH` of the task with `sprintId` (`null` for the backlog). A failed move shows a toast and
  leaves the row where it was. A guest and an archived project get no menu.
- **«Створити спринт»**: a button above the blocks for an owner, an admin and a member, outside an
  archive. It opens a dialog with name (empty means `Sprint <number>`), start date, end date and
  goal. An end before the start shows the field error under the end date. The new sprint appears as
  a block.
- **Change and delete**: «Змінити» opens the same dialog filled in; «Видалити» asks for
  confirmation, then the sprint goes and its tasks return to the backlog.
- Loading is a skeleton, a failed load is a `LoadError` with a retry, a project without sprints or
  tasks says so (the blocks stay: a new project shows an empty «Беклог»).
- Realtime: `sprint:created`, `sprint:updated` and `sprint:deleted` refresh the sprints; the
  existing task events refresh the tasks.

## Not in this change

Start and complete of a sprint, the sprint board, drag-and-drop between the blocks, velocity and
burndown, points and the sprint in the create-task dialog, a filter by points, sorting by points or
sprint, the sprint filter on the board.
