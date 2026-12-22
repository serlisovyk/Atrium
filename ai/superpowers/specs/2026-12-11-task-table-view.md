# The task list view of a project

Spec for MY-522: a second view of the project page, «Список»: a table of the tasks with filters,
sorting, search and pages, all of it kept in the address. The API does not change: `GET .../tasks`
already takes the filters, the sort and the page (`2026-12-09-task-list-filters.md`). The board does
not change.

## The address

The state lives in the search params of the project page (the `_project` layout route), so the link
of a list is the whole list: the colleague who opens it sees the same filters, sort and page.

| Param       | Values                                                         | Absent means           |
| ----------- | -------------------------------------------------------------- | ---------------------- |
| `view`      | `list`                                                         | the board              |
| `statusId`  | status ids of the project, comma-separated                     | any status             |
| `assignee`  | user ids, `me`, `none`, comma-separated                        | anyone                 |
| `labelId`   | label ids, comma-separated                                     | any labels             |
| `priority`  | `none`, `low`, `medium`, `high`, `urgent`, comma-separated     | any priority           |
| `deadline`  | `overdue`, `thisWeek`, `none`, comma-separated                 | any deadline           |
| `search`    | 1 to 100 characters                                            | no search              |
| `sort`      | `number`, `title`, `status`, `priority`, `dueDate`, `estimate` | the order of the board |
| `direction` | `asc`, `desc`; read only with `sort`                           | `asc`                  |
| `page`      | 1 and up                                                       | the first page         |

- The values are checked with the schema of the list request in `packages/shared`
  (`tasksQuerySchema`), field by field. A param that fails is dropped, the others stay: a malformed
  or hand-edited address shows the page with what is valid, never an error screen. An unknown `view`
  is the board.
- `today` is not in the address: the browser adds its own date to the request, so a link opened
  tomorrow still means «overdue» for the day it is opened.
- A number typed into the address (`search=12`) is read as text.
- Opening a task (`tasks/$number`) keeps all the params; closing the dialog returns to the same list
  with the same filters and page.
- Filters and sorting exist only in the list. Switching to the board keeps the params in the address
  (the board ignores them) so that switching back restores the list; the board itself looks as
  before.

## The switch

Next to the title of the project page: a two-option switch «Дошка / Список» (`Board` / `List`), a
radio group of the existing `SegmentedSwitch`. It changes `view` and nothing else. The chosen option
is the one in the address, so a reload and a shared link keep the view.

## The list

Under the switch: the filter panel, a line with the number of tasks found, the table (or the cards)
and the pager.

### Filters

One labelled control per filter, each a multi-select with search (`MultiSelectField`), except the
search box:

- **Статус**: the statuses of the project (colour dot and name), in the order of the board.
- **Виконавець**: «Я», «Без виконавця», then the members of the workspace by name.
- **Мітки**: the labels of the project (`LabelChip`).
- **Пріоритет**: the five priorities.
- **Дедлайн**: «Прострочені», «На цьому тижні», «Без дедлайну».
- **Пошук**: a search field (title, or a key like `WEB-12` or `12`). The address changes 300 ms
  after the last keystroke, not on every one. A search that is only spaces is no search.
- **Скинути фільтри**: a button, enabled only when something is filtered or searched; it clears the
  filters, the search and the page and keeps the view and the sort.
- Any change of a filter, of the search or of the sort goes back to the first page. The change adds
  a history entry for a filter and replaces the entry for typing, so Back does not step through
  every letter.
- An id in the address that is not in the project (a deleted status, a left member) stays in the
  request, matches nothing and is not shown as a chip.

### The table (from 1024 px)

Columns: key, title, status, assignee, priority, due date, estimate, labels. There are no points or
sprint columns yet (stage 16).

- The title is the link that opens the task dialog; the whole row is clickable through it. The key
  is plain text.
- Status: colour dot and name. Assignee: avatar and name, empty when none. Priority: a flag and the
  name, empty for «No priority». Due date: the date, with «overdue» for assistive technology and the
  overdue mark of the board when it is past and the task is open. Estimate as in the dialog
  (`1h 30m`). Labels: the chips, at most two and «+N», the full list in a tooltip, as on the board
  card. An empty cell is empty.
- A subtask is a row like any other; its title is followed by `Subtask of WEB-1`.
- **Sorting.** The headers key, title, status, priority, due date and estimate are buttons. A click
  sorts by the column ascending, a second click descending, a third clears the sort. The header of
  the sorted column has `aria-sort`, the others none; assignee and labels cannot be sorted. A new
  sort goes back to the first page.
- The keyboard: filters, headers, links and the pager are in the tab order; the multi-selects follow
  their own spec (`2026-12-11-task-label-picker.md`).

### The cards (below 1024 px)

The table becomes a list of cards, one per task, with the same link (the whole card is clickable):

- first line: the key and the title;
- below, a wrapping line: status, assignee, priority, due date (estimate and labels are not shown).

There are no headers there, so sorting is a separate pair of selects above the cards: «Сортування»
(the six columns and «За замовчуванням») and «Напрямок» («За зростанням» / «За спаданням», disabled
without a sort). The selects are not rendered in the table layout, the headers are not rendered in
the card layout. The filters are the same at every width and stack in one column on a phone.

### Pages

Fifty tasks a page. The `Pager` of the app shows under the list when there is more than one page;
changing the page changes `page` in the address. A page past the end (a stale link, a deleted task)
shows the last page.

### States

- **Loading**: a skeleton of rows with the table's shape; the filter panel is shown at once.
- **Error**: the `LoadError` with a retry (statuses, members and labels failing are retried
  together).
- **Empty project** (no filter, no search, no tasks): «У проєкті ще немає задач»; the create button
  stays where it is, in the header.
- **Nothing found** (a filter or search is set and no task matches): «Нічого не знайдено» with
  «Скинути фільтри». The two states are different texts.
- A task created, changed or deleted here, in the dialog or in another tab refreshes the list (the
  task events).
- Archive: the list reads the same; creating is hidden as on the board.

### Themes and widths

Tokens only; both schemes. At 390 px there is no horizontal scroll: the cards and the filters fit;
long titles wrap.
