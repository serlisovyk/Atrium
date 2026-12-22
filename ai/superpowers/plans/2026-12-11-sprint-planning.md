# Points, backlog and sprint planning

**Goal:** MY-526: the web side of story points and sprints. Behavior: the spec of the same name. The
API (`2026-12-11-sprints.md`) and `packages/shared` are ready: no change there.

## Author's decisions (issue, 2026-12-11, final)

- Tasks move between the backlog and the sprints by a «Перенести в…» menu on the task row, usable
  from the keyboard; no drag-and-drop. Nothing is left to decide in this plan; no stop for approval.

## Choices made in this plan

- **The backlog is a view, not a route.** It is `?view=backlog` of the `_project` layout, a third
  value of the switch next to `board` and `list`, as the author decided for the list: the task
  dialog (`tasks/$number`, a child of the same layout) opens over it and returns to it with no new
  route. `parseTaskListSearch` accepts `backlog`; `useProjectView(hasBacklog)` turns it into the
  board while the project has sprints switched off, and the switch offers it only then.
- **Two features, to keep the imports one way.** `features/sprints` is the data of a sprint
  (service, queries, realtime, the create, edit and delete controls with their forms) and imports no
  other feature but `workspaces`. `features/tasks` and `features/task-list` read sprints through it
  (the dialog field, the column, the filter). `features/backlog` is the view: it imports `tasks` and
  `sprints`, and `projects` renders it as it renders `Board`. Were the view inside `sprints`,
  `sprints` and `tasks` would import each other.
- **The switch in the settings is `features/projects`**: it is a field of the project (`PATCH` of
  the project), so `ProjectSprintsSection` uses the project mutation that exists and `projects`
  imports nothing new for it. `ProjectScreen` hands `hasSprints` (the project's `sprintsEnabled`) to
  `TaskList` and `Backlog` as a prop, so `task-list` and `backlog` never import `projects`, which
  imports them.
- **Points are always on, the sprint only with the switch.** The API accepts points in any project;
  only the sprint field, column, filter and view depend on `sprintsEnabled`.
- **Dialog fields are form fields.** `taskFormSchema` gets `points` and `sprintId` (strings, `''`
  for none); `buildTaskFields` adds the two selects (a text option per sprint,
  `FormFieldTextOption`) when the task is top-level (and for the sprint, when sprints are on);
  `toUpdateTaskRequest` sends only what changed, so a subtask or a project without sprints never
  sends them. The create dialog does not get them.
- **Backlog rows come from the whole task list** (`useTasksQuery`, no `sprint` filter and no page:
  all tasks of the project, already refetched by every task mutation and task event) grouped by a
  pure `groupBacklog(tasks, sprints, statuses)`; the sums are computed there, not in the components.
  A move is the existing task update with `sprintId`; the `meta` refetch refreshes the sums.
- **The move menu** is the existing `Menu` with `MenuItemRadio` (the arrows, Escape and the focus
  come from it), one per row; the accessible name carries the task key so that a screen reader tells
  the rows apart.
- **The sprint forms** are `Form` over a schema of the feature (`sprintFormSchema`: name up to 100,
  goal up to 1000, two optional dates, an end before the start is an issue on `endDate`); an empty
  name is not sent so the API gives `Sprint <n>`. The dates are `date` fields, `''` for none.
- **Realtime**: the project layer subscribes to the three sprint events and invalidates the sprints
  key; a deleted or a completed sprint's task changes arrive as `project:resync`, which already
  refreshes the tasks.
- **Tests**: `stubTasksApi` learns the sprints resource (list, create, update, delete) and the
  `sprintId` and `points` of `PATCH` and `POST`; `filterTasks` learns `sprint`. Fixtures `SPRINT`,
  `SECOND_SPRINT` in `sprints/testing`.

## Tasks (commits on the branch)

1. `docs:` this spec and plan, one commit, before any code.
2. `feat:` the data of a sprint: the service, `API_ROUTES` and `API_QUERY_KEYS`, the queries
   (`useSprintsQuery`, the create, update and delete mutations), the realtime subscription, the
   fixtures and the stub. Test first: the service spec.
3. `feat:` the switch «Спринти» in the project settings. Test first: the settings page spec.
4. `feat:` points: the dialog field (not for a subtask), the board card, the list column and card,
   the history text. Test first: dialog, card, column, event text.
5. `feat:` the sprint of a task: the dialog field, the list column, the `sprint` filter in the
   address, the history text. Test first.
6. `feat:` the backlog view: the switch option, the blocks with sums, the move menu. Test first:
   moving a task changes the sums, the keyboard moves it, the switch hides and shows the view.
7. `feat:` create, change and delete a sprint. Test first.
8. `docs:` `README.md`, `ai/map/web/`.

Each `feat:` commit holds its own tests, written first and seen red.

## Verification

The checks of `AGENTS.md`, then by hand in the browser against my own API (port 3526, Postgres
15526, Redis 16526) and the web app on 5526: an admin switches sprints on, creates «Sprint 1», moves
three tasks into it by the menu with the mouse and with the keyboard only, the sum of the points
changes at once; points in the dialog, a subtask without the field; the sprint column and the
filter, a copied address; edit and delete a sprint; the switch off and on; a member (no switch) and
a guest (read-only); desktop and 390 px; light and dark.
