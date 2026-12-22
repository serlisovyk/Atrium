# «Мої задачі» as a board

**Goal:** MY-670. Behavior is in `../specs/2026-12-13-my-670-my-tasks-board.md`. No change to the
API, `packages/shared` or `packages/ui`.

**Decisions:** `own-components-and-css-modules`.

## Author's answers (issue, 2026-12-13)

- The statuses of the projects come from the existing status query of each project of the list
  (TanStack Query cache); the contract does not change, there is no API task.
- The order in a column: by deadline (none last), equal ones by the task key.
- The card is the `BoardCard` of the project board with the key and the name of the project; the
  look of the card from MY-669 comes by itself.

## Choices made in this plan

- **The view switch** is a `SegmentedSwitch` in the header of `MyTasksScreen`; the route gets
  `validateSearch` (`parseMyTasksSearch`: `view` is `board` or nothing), the hook `useMyTasksView`
  reads and changes it through `getRouteApi`, like `useTaskListSearch`.
- **Reuse from `features/board`, not a copy.** The board's strip (`.board`: scroll, snap, the 390 px
  layout) becomes `BoardStrip`; the column's frame (header with swatch, title, count, actions, list,
  empty text, styles) becomes `BoardColumnFrame`, and `BoardColumn` renders it with its reorder and
  add button; the sensors, the collision detection and the announcements of `useBoardDrag` become
  `useBoardDndSetup(columns)`. `BoardCard`, `BoardCardOverlay`, `useDropAnimation` and the keyboard
  and collision utilities are exported as they are. The only change to `BoardCardContent` is an
  optional `projectName` shown beside the key.
- **A column is a `BoardColumnData`.** The four columns are `{ status, cards }` with a stand-in
  `Status` (`id` the group id, the name from the label, a colour, the first category), so the
  collision, keyboard and announcement code of the board works on them untouched. A card is
  `BoardCardData` plus `project` (key and name); no assignee (it is the user), no labels (they would
  need a query per project).
- **Columns are the groups of `MY_TASK_GROUPS`.** A definition gets `boardLabelKey` and `color`;
  `MY_TASK_BOARD_ORDER` gives the board order (the list keeps its own). Board labels are their own
  keys («Не розпочато», «Готово»).
- **Utils of `features/my-tasks`:** `toMyTaskBoardColumns(myTasks, now, getName)` (group, sort,
  always four columns), `compareMyTasks` (deadline, then key),
  `findColumnStatus(statuses, categories)` (the first status by rank, the categories in order),
  `placeMyTask(myTasks, taskId, status)` (the optimistic preview).
- **Statuses:** `statusesQueryOptions` joins `features/tasks` (exported, `useStatusesQuery` uses
  it); `useMyTaskStatuses(slug, projectKeys)` runs `useQueries` over the projects of the answer. A
  project whose statuses are not loaded has no target.
- **The move:** `useMoveTaskStatusMutation(slug)` in `features/tasks` (variables: project key,
  number, status id; `PATCH` through `tasksService`; it invalidates the project's tasks and
  `myTasks` in `onSettled`, so the call's own `onSettled` runs after the refetch). The hook
  `useMyTasksBoardDrag` keeps a `moved` preview (task id and status) like the board's `placement`,
  applies it with `placeMyTask`, clears it on settle and toasts on error (`board.moveError`).
- **Smaller shared pieces that came with it:** `BoardSkeleton` (the strip of loading columns) and
  `useShowMoveError` (the move error toast) are exported from `features/board` too. The router types
  the `search` of a link by every route, so `TaskLink` and `useCloseTaskDialog` keep the address
  params with `search: true` instead of a reducer that returned the previous search.
- **Components** (`features/my-tasks`): `MyTasksBoard` (DndContext, columns, overlay, skeleton,
  error), `MyTasksBoardColumn` (`BoardColumnFrame` + a sortable column droppable, cards, the blocked
  notice), `MyTasksViewSwitch`. `MyTasksScreen` keeps the loading, error and empty states for both
  views and picks list or board; its CSS gets the wide, full-height layout of the board.
- **Locale keys:** `myTasks.view.*` (label, list, board), `myTasks.board.columns.*`,
  `myTasks.board.noStatus`.

## Changes

- `features/board`: `BoardStrip`, `BoardColumnFrame`, `useBoardDndSetup`, `projectName` on the card,
  exports; the CSS spec follows the moved styles.
- `features/tasks`: `statusesQueryOptions`, `useMoveTaskStatusMutation`.
- `features/my-tasks`: constants, types, utils, hooks, components, the route search, fixtures and
  the stub's statuses.
- `app/routes`, `pages/my-tasks-page`: `validateSearch`; the locales.
- Tests first: the utils (layout by category, order, first status of the category, preview), the
  board screen (columns, cards with the project, drag by keyboard into «В роботі» sends `PATCH` with
  the first started status, blocked column, guest, error rollback, the view in the address),
  `BoardColumnFrame` through the project board's existing specs.
- Docs: `ai/map/web/features/views.md` (split if over the limit), `app.md` routes line if needed,
  `README.md` line.

## Verification

Repo checks; in the browser with the demo data: Olena, «Дошка», THS-6 into «В роботі» gets the
status «Пишу»; desktop and 390 px, mouse and keyboard drag, both schemes.
