# «Мої задачі» as a board

Spec for MY-670: the page `workspaces/<slug>/my-tasks` gets a second view. Web only, no API,
`packages/shared` or `packages/ui` change.

## Behavior

- The header of the page holds the title and a switch «Список / Дошка» (the `SegmentedSwitch` of the
  project, a `radiogroup` named «Вигляд»). The view is in the address: `?view=board` is the board,
  no `view` (or an unknown one) is the list, which stays as it is. Choosing the list drops the
  param; a copied link opens the same view.
- The board has four columns, always shown, in the order «Беклог», «Не розпочато», «В роботі»,
  «Готово». A task is in the column of the category of its status (done and canceled together, as
  the list groups do). The count of tasks is in the column header.
- The cards are the `BoardCard` of the project board plus the project: its name sits beside the key
  (`WEB-1 · Website`). A click on the title opens the task at the address of its project; closing it
  returns to the board.
- A column is ordered by deadline, earliest first, tasks without a deadline last, equal deadlines by
  the task key. A task is never ordered by hand: a drop does not change the order inside a column.
- A column without tasks says «Немає задач». A pending load is a skeleton of columns, a failed one
  the error with a retry, no tasks at all the same empty state as the list.
- Drag and drop: a card moves to another column by mouse, a touch (250 ms) and the keyboard (Space
  picks up, arrows move, Space drops, Escape cancels; the dnd-kit announcements read the column
  names). The drop sets the status of the task to the first status (by rank) of the column's
  category in the task's own project (`PATCH` with `statusId`); the column «Готово» takes the first
  done status, else the first canceled one. The card is in its new column at once and goes back with
  a toast «Не вдалося перемістити задачу. <reason>» when the server refuses.
- A task of a project that has no status of the category cannot go there: while such a card is
  dragged the column says «У проєкті немає статусу для цієї колонки» and a drop on it sends nothing.
  A card that is dropped on its own column sends nothing.
- A guest drags only the tasks that are assigned to them (`getTaskAccess`); a task a person may not
  move has no drag. Tasks of archived projects are not in «Мої задачі», as before.
- The statuses of each project of the list come from the status query of the project (cached by
  TanStack Query). Until they are loaded no card can be dropped.
- Real time is the one of the list (`useMyTasksRealtime`): a task event of an active project
  refreshes the board.
- From 48rem the board fills the window height and each column scrolls inside itself; on a phone
  (390 px) the page scrolls and the columns snap one at a time, like the project board.
- The tab title stays «Мої задачі · <workspace> · Atrium».
