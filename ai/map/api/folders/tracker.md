# Map: API, tracker

`apps/api`: projects, statuses, labels, sprints, tasks and their time. Routes are in OpenAPI. The
index is `README.md`.

| Folder / file                               | Holds                                                            |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `src/modules/tracker/projects/`             | projects: CRUD, MCP tools; archive and setup services            |
| `src/modules/tracker/projects/access/`      | `ProjectAccessService`: who sees and writes a project            |
| `src/modules/tracker/projects/analytics/`   | analytics: summary and workload in one service                   |
| `src/modules/tracker/projects/time-report/` | time report by sprint and by period; owner services only         |
| `src/modules/tracker/projects/guests/`      | guests of a project, MCP tools                                   |
| `src/modules/tracker/projects/sample/`      | a filled project made through the tracker services               |
| `src/modules/tracker/projects/icon/`        | the icon of a project: endpoints, release on a deletion          |
| `src/modules/tracker/statuses/`             | statuses, MCP tools; `StatusesRemovalService` deletes one        |
| `src/modules/tracker/labels/`               | labels of a project, MCP tool                                    |
| `src/modules/tracker/sprints/`              | sprints: CRUD, MCP tool; services for lifecycle and name lookup  |
| `src/modules/tracker/sprints/charts/`       | velocity and burndown                                            |
| `src/modules/tracker/tasks/`                | tasks: `TasksService`, `TasksMoveService`, `TasksReadService`    |
| `src/modules/tracker/tasks/tasks.mcp.ts`    | the MCP tools of tasks                                           |
| `src/modules/tracker/tasks/trash/`          | the trash: put in, list, restore, purge; own repository (leaf)   |
| `src/modules/tracker/tasks/reports/`        | `TaskReportsService`, own read-only repository (leaf)            |
| `src/modules/tracker/tasks/purge/`          | `TaskPurgeService`: deletes expired trash (leaf)                 |
| `src/modules/tracker/tasks/reminders/`      | `TaskRemindersService`: tasks due soon or overdue (leaf)         |
| `src/modules/tracker/tasks/active/`         | `ACTIVE_TASK`, `TRASHED_TASK`: soft-delete filters (leaf)        |
| `src/modules/tracker/tasks/templates/`      | task templates, a task made from one                             |
| `src/modules/tracker/tasks/{board,my}/`     | the board (MCP tool), my tasks of a workspace                    |
| `src/modules/tracker/tasks/comments/`       | comments of a task and their mentions                            |
| `src/modules/tracker/tasks/attachments/`    | the files of a task: list, add, remove                           |
| `src/modules/tracker/tasks/feed/`           | the feed of a task: events and comments                          |
| `src/modules/tracker/tasks/history/`        | `TaskHistoryService`, `TaskHistoryRepository`                    |
| `src/modules/tracker/tasks/cascade/`        | `TaskCascadeService`: task writes caused by statuses and members |
| `src/modules/tracker/tasks/link{s,ing}/`    | `links/`: `TaskLinksService` (leaf); `linking/`: routes          |
| `src/modules/tracker/tasks/watch{ers,ing}/` | `watchers/`: service, listeners; `watching/`: routes             |
| `src/modules/tracker/tasks/time-entries/`   | time entries of a task                                           |
| `src/modules/tracker/tasks/timer/`          | the timer routes                                                 |
| `src/modules/tracker/time-entries/`         | `TimeEntriesService`: entries and sums                           |
| `src/modules/tracker/task-timers/`          | `TaskTimersService`, `TaskTimersCloseService`: timer, its entry  |
| `src/modules/tracker/search/`               | search over tasks, projects and comments                         |
| `src/modules/tracker/text-images/`          | `TextImagesService`: which pictures the texts hold (leaf)        |

`time-entries` and `task-timers` stay in `tracker/`: `tasks.module` imports them, so inside `tasks`
they would make a runtime cycle.

Every tracker module emits `*_BUS_EVENT` events (`shared/constants`); `realtime/listeners/` sends
them to sockets.
