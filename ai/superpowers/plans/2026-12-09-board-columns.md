# The board: columns and cards

**Goal:** MY-504: the project page shows the board instead of `TaskList`. Behavior: the spec of the
same name. Builds on MY-503 (`GET .../board`, schema `boardResponseSchema`) and MY-502 (the dialog
route). No change to `apps/api` or `packages/shared`. Drag and drop (MY-505) and labels (MY-520)
come later and build on this.

**Decisions:** `tanstack-query-for-server-state`, `own-components-and-css-modules`,
`tanstack-router`.

## Author's decisions (2026-12-09, final)

- **Narrow card: a container query at one threshold.** The card is a size container; under about
  14rem the priority and the deadline lose their text and stay as icons with the same accessible
  name and a `title`; the key, the title, the avatar, the overdue mark and the subtask progress
  always stay. (Rejected: a wrapping meta row; a compact card, which hides an overdue task.)
- **390 px: scroll-snap on the same sideways strip.** A column is `calc(100% - peek)` wide,
  `scroll-snap-type: x mandatory`, `scroll-snap-align: start`, `scroll-snap-stop: always`, the next
  column peeks out; from `48rem` the columns have a fixed width and the snap is `proximity`. It must
  stay compatible with drag and drop (MY-505): the strip is the one scroll area. (Rejected: a status
  switcher, which cannot drag to a column off the screen; plain scroll.)
- **The board page is full width.** `ContentColumn` gets `data-content-width="wide"` next to
  `narrow`: no maximum inline size. The project page sets it.

Nothing is left to decide in the plan.

## Choices made in this plan

- **A feature of its own.** `features/board`: it imports `features/tasks` (the link, the create
  dialog, the priority and date helpers), `features/statuses` (`StatusSwatch`) and
  `features/members`; none of them imports it, so there is no cycle. `ProjectScreen` renders `Board`
  where it rendered `TaskList`, passing the key and whether the project is archived. `TaskList`,
  `TaskGroup`, `TaskRow`, `TaskRowSkeleton`, `groupTasks` and `useProjectTasks` of `tasks` are the
  temporary list and are deleted; `TaskLink` stays and is exported.
- **Data.** `boardService.get(slug, key)` and `useBoardQuery` in `features/board` (service, queries
  and schemas as in the other features; `boardResponseSchema` of `@atrium/shared`). The key is
  `API_QUERY_KEYS.projectBoard` nested under `projectTasks`, so every task mutation that invalidates
  the tasks list refreshes the board too: no change to the mutations. The dialog keeps reading the
  task from the tasks list query, since the board leaves out old closed tasks and a direct link to
  one must still open. The board query stays on a project page; the tasks list is fetched when a
  dialog opens. The board query also writes the statuses of its answer into the statuses cache, so
  the create dialog (statuses from there) opens ready and takes the focus on its title.
- **Columns.** `groupBoard(statuses, tasks, members)` is a pure function: a group for every status
  (empty ones included), the cards in the answer's order, the assignee member, the parent key of a
  subtask. It replaces `groupTasks`.
- **Overdue.** `isOverdue(dueDate, closedAt, today)` compares the date part with the local today; a
  closed task is never overdue. The cards take `today` from one read per render.
- **The «+».** `useCreateTaskStore` keeps the chosen `statusId` next to `isOpen` (`open(statusId?)`,
  `close` clears it); `useOpenCreateTask` returns `open`, the dialog takes the status from the
  store, falling back to `getDefaultStatusId`. The button of a column is shown by the same rule as
  `CreateTaskButton` (`TASK_EDITOR_ROLES`, not archived); the dialog itself stays mounted by
  `CreateTaskButton` in the header.
- **Card.** The title link covers the card with a `::after` (as the old row did), so mouse and
  `Enter` open the dialog and a link opens in a new tab; the focus ring is drawn on the card.
  Priority and due date reuse `formatDueDate` and the priority labels; the estimate is not shown.
- **Skeleton.** `SkeletonList` of `@atrium/ui` stacks its rows in a column, so the board skeleton is
  one `role="status"` group like it, laid out as columns: `SkeletonList` got a `direction` option
  (`column`, `row`). `VisuallyHidden` (the overdue text) is exported from `@atrium/ui`; the board
  tokens (`--board-column-width`, `--board-column-peek`) are in its tokens file.
- **Strings.** `board.*` in both locales; the shared words (`tasks.options.priority`,
  `common.retry`) are reused.
- **Test stub.** `stubTasksApi` answers `GET .../board` (the 14-day rule is the API's, so the stub
  only filters what a test marks closed).

## Tasks

Commits on `my-504-board-columns`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Columns.** Test first: a column per status in the order of the statuses, cards by the order of
   the answer, empty column text, the count; loading skeleton, the error with a retry. Then the
   service, the query, `groupBoard`, the columns, `ProjectScreen` switched, the temporary list
   removed (`feat:`).
3. **Cards.** Test first: key, title, avatar, priority, deadline and its overdue mark (fake clock),
   subtask progress, the subtask label with and without the parent, a click and `Enter` open the
   dialog at its address. Then the card (`feat:`).
4. **The «+».** Test first: «+» opens the dialog with the column's status, the new task appears in
   that column, a guest and an archived project have no «+», the header button and `C` still use the
   default status. Then the store change and the buttons (`feat:`).
5. **Layout.** The wide content column (test first, as `narrow` is tested), the sideways scroll, the
   narrow-card rule and the paging chosen above, in CSS; checked in the browser at both widths and
   in both schemes (`feat:`; CSS is not unit-tested).
6. **Docs.** `ai/map/web.md` and the README line (`docs:`); the locales go in their feature commits.
