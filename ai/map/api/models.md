# Map: API, models

Each model has one owner; other modules go through its service (`ai/rules/architecture/`, Data access):

| Model                               | Owner                             | Also read by                                              |
| ----------------------------------- | --------------------------------- | --------------------------------------------------------- |
| `user`                              | `identity/users`                  |                                                           |
| `refreshToken`                      | `identity/sessions`               |                                                           |
| `passwordResetLink`                 | `identity/password-reset`         |                                                           |
| `auditEvent`                        | `audit`                           |                                                           |
| `workspace`                         | `workspaces/workspaces`           |                                                           |
| `membership`                        | `workspaces/members`              | `workspaces/access` (own repository, reads only)          |
| `invite`                            | `workspaces/invites`              |                                                           |
| `project`, `projectGuest`           | `tracker/projects` (and `guests`) | `tracker/projects/access`                                 |
| `status`                            | `tracker/statuses`                |                                                           |
| `label`, `taskLabel`                | `tracker/labels`                  |                                                           |
| `sprint`                            | `tracker/sprints`                 |                                                           |
| `taskTemplate`, `taskTemplateLabel` | `tracker/task-templates`          |                                                           |
| `task`                              | `tracker/tasks`                   | `tasks/cascade` writes the bulk changes                   |
| `taskEvent`, `taskComment`          | `tasks/history`, `tasks/comments` |                                                           |
| `taskLink`                          | `tasks/links`                     | `tasks/linking`: the routes and the rules                 |
| `timeEntry`                         | `tracker/time-entries`            | `TasksReadService`, `analytics`, `time-report`: the sums. |
| `taskTimer`                         | `tracker/task-timers`             |                                                           |
