# Map: API, tracker

`apps/api`: projects, statuses, labels, sprints, tasks and their time. A module row names its routes and its guard. The index is `README.md`.

| Folder / file                               | Holds                                                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `src/modules/tracker/projects/`             | projects: CRUD, archive, default or copied statuses; `ProjectsRepository`                         |
| `src/modules/tracker/projects/access/`      | `ProjectAccessService`: `findVisible*`, `findForWrite`, `canSee`; a leaf, own repository          |
| `src/modules/tracker/projects/analytics/`   | analytics summary and workload by person: `ProjectAnalyticsModule`, owner services only           |
| `src/modules/tracker/projects/time-report/` | time report by sprint and by period: `TimeReportModule`, owner services only                      |
| `src/modules/tracker/projects/guests/`      | guests of a project: list, add, remove; `ProjectGuestsRepository`; part of `ProjectsModule`       |
| `src/modules/tracker/statuses/`             | statuses of a project: list, add, edit, move, delete; `StatusesRepository`                        |
| `src/modules/tracker/labels/`               | labels of a project: list, add, edit, delete; `LabelsRepository`, `TaskLabelsRepository`          |
| `src/modules/tracker/task-templates/`       | task templates: CRUD, a task made from one; a repository for templates and for labels             |
| `src/modules/tracker/sprints/`              | sprints of a project: CRUD, start, complete; `SprintsRepository`                                  |
| `src/modules/tracker/sprints/charts/`       | velocity and burndown of sprints, read from the task history: `SprintChartsModule`                |
| `src/modules/tracker/tasks/`                | tasks: `TasksService`, `TasksMoveService` write; `TasksReadService` reads; `TasksRepository`      |
| `src/modules/tracker/tasks/trash/`          | the trash of a project: list, restore, delete for good, empty; `TaskTrashService`                 |
| `src/modules/tracker/tasks/purge/`          | `TaskPurgeService`: deletes the trashed tasks past the retention in batches; leaf, own repository |
| `src/modules/tracker/tasks/active/`         | `ACTIVE_TASK`, the filter of live tasks, for modules outside `tasks`; a leaf                      |
| `src/modules/tracker/tasks/{board,my}/`     | the board of a project, my tasks of a workspace: controllers, services of `TasksModule`           |
| `src/modules/tracker/tasks/comments/`       | comments of a task: list, add, change, delete; `TaskCommentsRepository`                           |
| `src/modules/tracker/sample-project/`       | `POST .../projects/sample`: a filled project through the tracker services                         |
| `src/modules/tracker/search/`               | search over tasks, projects and comments of a workspace: `SearchModule`, raw SQL, own repository  |
| `src/modules/tracker/time-entries/`         | `TimeEntriesService`: entries, sums; `TimeEntriesRepository`; `TasksModule`, timers import it     |
| `src/modules/tracker/tasks/time-entries/`   | time entries of a task: list, add, change, delete one's own                                       |
| `src/modules/tracker/task-timers/`          | `TaskTimersService`: the timer, its stop into an entry; `TaskTimersRepository`; many import it    |
| `src/modules/tracker/tasks/timer/`          | the timer routes: start on a task, `GET /timer`, `POST /timer/stop`                               |
| `src/modules/tracker/tasks/link{s,ing}/`    | `links/`: `TaskLinksService`, `TaskLinksRepository`, a leaf; `linking/`: routes, rules            |
| `src/modules/tracker/tasks/watch{ers,ing}/` | `watchers/`: `TaskWatchersService`, `listeners/` (auto-watch, clean-up); `watching/`: routes      |
| `src/modules/tracker/tasks/feed/`           | the feed of a task: events and comments merged by time, a cursor                                  |
| `src/modules/tracker/tasks/history/`        | `TaskHistoryService`: events, a feed page, completions, cycle; `TaskEventsRepository`             |
| `src/modules/tracker/tasks/cascade/`        | `TaskCascadeService`: the task writes a status or a member change causes; own repository          |

- Every tracker module emits `*_BUS_EVENT` events (constants in `*.constants.ts`, payloads in `*.types.ts`); `realtime/listeners/` sends the sockets.
