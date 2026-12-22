# The task list view of a project

**Goal:** MY-522: the «Список» view of the project page, with filters, sorting, search and pages in
the address. Behavior: the spec of the same name. No change to `apps/api` or `packages/shared`.

## Author's decisions (2026-12-11, final)

- The view is the search param `?view=list` of the `_project` layout route, beside the filters; no
  route of its own. Opening a task keeps the params, closing the dialog returns to the same filtered
  list.
- The status filter is by the concrete statuses of the project (`statusId`), several; no category
  filter now.
- At 390 px the table becomes cards (key and title, below them status, assignee, priority, due
  date); sorting there is a separate select of the field and the direction.
- Filters only in the list; the board does not change.
- No points or sprint columns: stage 16 adds them.

Nothing is left to decide; no stop for approval.

## Choices made in this plan

- **A feature of its own, `features/task-list`**, a sibling of `board`: it owns the list service,
  its query, the filters, the table and the cards, and reads statuses, members and labels through
  the indexes of `tasks`, `members` and `labels`. `projects` renders it (`ProjectScreen` picks
  `Board` or `TaskList` by `view`, as it already renders `Board`); `features/tasks` stays free of
  it.
- **The address is validated by a function, not by the schema object.** `validateSearch` of
  `_project` is `parseTaskListSearch`, which checks each param with its field of
  `tasksQuerySchema.shape` and drops only the failing ones. The router would otherwise hand the UI
  the _output_ of the shared schema (arrays) while the address and every `navigate` must hold the
  _input_ (the comma-separated strings the API takes), so a plain `validateSearch: tasksQuerySchema`
  would force a second conversion in every call. The search object is therefore the strings of the
  address (`TaskListSearch`); the UI splits a list with `FILTER_VALUE_SEPARATOR` and joins it back.
  The router reads a bare number as a number (`search=12`), so the parser turns a number or a
  boolean into text first. `VALUE_SEPARATOR` is not exported by `@atrium/shared`; the feature keeps
  its own constant rather than changing the package (an export would remove the copy: noted in the
  report).
- **`today` is added when the request is built**, from the browser date (`getLocalDate(now)`),
  always, never in the address (a shared link means «overdue» on the day it is opened).
  `getLocalDate` is the date part of `isOverdue`, so both live in `features/tasks/utils` (moved from
  `features/board`, which imports them from the `tasks` index): the table and the board mark an
  overdue date by one rule.
- **The request** is a method of the feature's own `TaskListService` (`list(slug, key, request)`,
  `tasksResponseSchema` from the shared package, `page` always sent, `pageSize` left to the default
  50 of `TASKS_PAGE_SIZE_DEFAULT`). The key `projectTaskList(slug, key, request)` is nested under
  `projectTasks`, so every task mutation and every task event (`useProjectRealtime`) refreshes the
  list and the dialog's own list is unaffected.
- **The task dialog is unchanged**: it still takes its task from `useTasksQuery`, the whole list.
  `TaskLink` and `useCloseTaskDialog` pass `search: (previous) => previous`, so opening and closing
  keeps the params; `history.back()` already returns to the same address.
- **Table or cards is decided in JS** (`useMediaQuery` in `shared/hooks`, over
  `useSyncExternalStore`, the query `(width >= 64rem)`: eight columns do not fit a tablet), not by
  hiding one of two copies with CSS: the DOM holds one layout, so the links, headers and selects are
  never doubled for assistive technology or for the tests.
- **Sorting** is a cycle in a pure util, `getNextSort(current, column)`: ascending, descending,
  none. The headers and the two mobile selects both call the same hook function.
- **Search debounce**: the box is uncontrolled-by-address (its own local text) and writes the
  address 300 ms after the last keystroke with `replace`; the text re-syncs when the address changes
  from outside (a reset, Back). The delay is the constant `SEARCH_DEBOUNCE_MS`.
- **Filters are `MultiSelectField`s** (already in `packages/ui`), one `FilterField` over the generic
  option list; the five option lists are built in a hook from the statuses, members, labels and the
  i18n texts. A reset clears `statusId`, `assignee`, `labelId`, `priority`, `deadline`, `search`,
  `page` and keeps `view`, `sort` and `direction`.
- **Rows** are derived by a pure `toListRows(tasks, statuses, members, labels, now)` (like
  `groupBoard`).
- **Row click** is the stretched link: the title link covers the row with a pseudo-element, so the
  row is one real link (no `onClick` on a `tr`).
- **Stub of the tests**: `stubTasksApi` answers `GET .../tasks` with the filters it understands
  (`statusId`, `priority`, `search` by title or key, `page`, `pageSize`) and a true `total`; the
  specs assert the query string of the requests through the fetch mock.

## Tasks (commits on the branch)

1. `docs:` this spec and plan (one commit, before any code).
2. `refactor:` move `isOverdue` to `features/tasks/utils` with `getLocalDate`, export both,
   `formatEstimate` and `useEstimateUnits` from the `tasks` index; the board imports them from there
   (tests move with the util).
3. `feat:` the view switch and the address: `parseTaskListSearch` (spec first), `view` on the
   `_project` route, `ProjectViewSwitch`, `TaskLink` and the close fallback keep the params;
   `ProjectScreen` renders the board or an empty `TaskList` shell. Test first: the address and the
   switch, the project page spec.
4. `feat:` the table: service, key, query hook, `toListRows` and `getNextSort` (specs first), the
   table with the sortable headers, the cards with the sort selects, `useMediaQuery`, the pager, the
   loading, error, empty and nothing-found states, the stub of the list.
5. `feat:` the filter panel: the five multi-selects, the debounced search, the reset, the locale
   keys in `uk` and `en`, and the specs that a filter changes the address and the request and an
   address with filters opens the filtered list.
6. `docs:` `README.md`, `ai/map/web.md` (trimmed to its limit).

Each `feat:` commit holds its own tests, written first and seen red.

## Verification

The checks of `AGENTS.md`, then by hand in the browser against my own API (port 3522, Postgres
15522, Redis 16522) and the web app on 5522: a project of about 60 tasks with statuses, members,
labels, priorities and due dates; «my overdue high-priority tasks» built from the filters, the
address copied into a second tab; sorting by each column and the third click; search by title and by
key; the pager; the empty project and the nothing-found text; a task opened from the list and closed
back to the same filters; a malformed address; desktop and 390 px; mouse and keyboard only; light
and dark.
