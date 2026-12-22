# Map: web app, task views

The views of a project page are chosen by `?view=` of the `_project` route; `my-tasks` is a
workspace page.

| Feature folder         | Holds                                                        |
| ---------------------- | ------------------------------------------------------------ |
| `features/board`       | the board: `useBoardQuery`, `BoardColumn`, `BoardCard`, dnd  |
| `features/my-tasks`    | `workspaces/$slug/my-tasks`: the list and `?view=board`      |
| `features/task-list`   | the «Список» view: `useTaskListQuery`, filters, sorting      |
| `features/backlog`     | the «Беклог» view (sprints on): `useBacklog`, `groupBacklog` |
| `features/sprints`     | sprint forms, queries, `VelocityChart`, `SprintBurndown`     |
| `features/time-report` | the «Час» view: `resolveTimeReportScope`, `useTimeReport`    |
| `features/analytics`   | the page `projects/$key/analytics`: `ProjectAnalyticsPage`   |

- `my-tasks` reuses `BoardStrip`, `BoardColumnFrame`, `BoardCard` of `features/board`.
- `analytics` renders `VelocityChart` and `BurndownChart` of `features/sprints`.
- The query keys of a project's views sit under `projectTasks`, so task events refresh them.
