# Map: web app, projects and settings

| Feature folder / part          | Holds                                                        |
| ------------------------------ | ------------------------------------------------------------ |
| `features/projects`            | the list, the create dialog, `ProjectLayer`, `ProjectScreen` |
| `features/projects` (settings) | the project settings page, a section per topic               |
| `features/statuses`            | the statuses settings section                                |
| `features/task-templates`      | the task templates settings section                          |
| `features/labels`              | the labels settings section, `useLabelsQuery`                |
| `features/trash`               | the page `projects/$key/trash`                               |

- `features/statuses` reads `useStatusesQuery` and `useTasksQuery` of `features/tasks`; `tasks`
  never imports it.
- The sidebar section of projects (`SidebarProjects`) is in `app/layout`, not here.
- `CreateSampleProjectButton` (`features/projects`) is used by `FirstSteps` (`features/onboarding`).
