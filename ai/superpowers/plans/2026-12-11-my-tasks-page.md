# The «Мої задачі» page

**Goal:** MY-524: the page of a workspace with the caller's tasks by group. Behavior: the spec of
the same name. No change to `apps/api` or `packages/shared`.

## Author's decisions (2026-12-11, final)

- Hotkey `G M`, through the shortcut registry.
- Group order: «В роботі» (started), «Не розпочаті» (unstarted), «Беклог» (backlog), «Нещодавно
  завершені» (done and canceled), as the API sorts.
- A row opens the task at its own address in its project (the dialog route of MY-502); no route over
  «Мої задачі».
- Updates: the page joins the rooms of the visible projects and invalidates the my-tasks query on
  task events; the API is not changed.

Nothing is left to decide; no stop for approval.

## Choices made in this plan

- **`G M` was taken by «Учасники».** The author's answer names `G M` for the new page, so the plan
  gives it to «Мої задачі» and moves «Учасники» to `G U` (the sidebar tooltip, the shortcut list,
  the README and the tests follow). Reported to the author as a point to confirm: one constant each
  in `SHORTCUTS` flips it.
- **A feature of its own, `features/my-tasks`:** service (`GET .../my-tasks`,
  `myTasksResponseSchema`), query (`useMyTasksQuery`, key `myTasks(slug)` under the workspace key),
  the grouping util, the screen, the group, the row and the realtime hook. It reuses
  `TaskListStatus`, `TaskListDueDate` and `TaskListPriority` of `features/task-list` (exported from
  its index: the same cells as the list) and `TaskLink`, `isOverdue`, `formatEstimate` of
  `features/tasks`.
- **Grouping is a pure `toMyTaskGroups(myTasks, now)`:** the groups come from the constant
  `MY_TASK_GROUPS` (id, the categories it takes, the heading key); empty groups are dropped; the
  order inside is the API's; each item is `{ myTask, isOverdue }`, so the row has no date logic.
- **Rooms:** a new `useProjectRooms(projectIds)` in `shared/realtime` (the plural of
  `useProjectRoom`, a loop of `keepRoomJoined`, which hooks cannot do). The ids are the active
  projects of `useProjectsQuery`, which the API already narrows to what the caller can see. The
  events are the project room's own `PROJECT_ROOM_SUBSCRIPTIONS` (exported by `features/projects`),
  the handler invalidates `myTasks(slug)`. Joining announces the caller in the presence of each
  project: the author chose the rooms, the API stays as it is, the report names the side effect.
- **No task mutation refreshes the page:** it is not mounted while a dialog is open over a project,
  and it refetches when it mounts again.
- **The row is the stretched link** of the list cards (no `onClick` on an `li`); one layout for
  every width, wrapping.
- **Tests:** `stubMyTasksApi` wraps `stubTasksApi` (the dialog needs the project's tasks) and
  answers `GET .../my-tasks`.

## Tasks (commits on the branch)

1. `docs:` this spec and plan.
2. `feat:` the page: `ROUTES.MY_TASKS`, `API_ROUTES.myTasks`, the key, the service, the query,
   `toMyTaskGroups` (spec first), the screen with loading, error, empty and filled states, the route
   and the page, the titles and the locale keys in `uk` and `en`. Test first: the groups and their
   order, the empty state, a row opening its task.
3. `feat:` the entry points: the sidebar item and `G M` (`G U` for «Учасники»), with their specs
   updated first.
4. `feat:` the updates: `useProjectRooms`, the subscription on the page; test first: the rooms
   joined and left, an event refetches.
5. `docs:` `README.md` and `ai/map/web/`.

## Verification

The checks of `AGENTS.md`, then by hand in the browser against my own API (port 3524, Postgres
15524, Redis 16524) and the web app on 5524: two projects with tasks in every category, one overdue;
the page, a row opened and closed back, a second tab changing a task, the empty workspace, the keys,
the collapsed sidebar; desktop and 390 px, keyboard and mouse, light and dark.
