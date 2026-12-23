# Map: API, models

The model files lie in `apps/api/prisma/models/` by owner: `identity/`, `workspaces/`, `tracker/`,
`tracker/tasks/`; the shared `auditEvent`, `file`, `notification` and `savedItem` in the root.

Each model has one owner, each module one repository; other modules go through its service
(`ai/rules/architecture/`, Data access):

| Model                               | Owner                             | Also read by                                                         |
| ----------------------------------- | --------------------------------- | -------------------------------------------------------------------- |
| `user`                              | `identity/users`                  |                                                                      |
| `refreshToken`                      | `identity/sessions`               |                                                                      |
| `oauthAccount`                      | `identity/oauth`                  |                                                                      |
| `passwordResetLink`                 | `identity/password-reset`         |                                                                      |
| `accessToken`                       | `identity/access-tokens`          |                                                                      |
| `auditEvent`                        | `audit`                           |                                                                      |
| `notification`                      | `notifications`                   |                                                                      |
| `notificationPreference`            | `notifications/preferences`       | `notifications/queue` (through its service)                          |
| `savedItem`                         | `saved`                           |                                                                      |
| `workspace`                         | `workspaces/workspaces`           | `workspaces/access` (own repository, which ids exist)                |
| `membership`                        | `workspaces/members`              | `workspaces/access` (own repository, reads only)                     |
| `invite`                            | `workspaces/invites`              |                                                                      |
| `project`, `projectGuest`           | `tracker/projects` (and `guests`) | `tracker/projects/access` (own repository, reads only), `search`     |
| `status`                            | `tracker/statuses`                | `search` (own repository, reads only)                                |
| `label`, `taskLabel`                | `tracker/labels`                  |                                                                      |
| `sprint`                            | `tracker/sprints`                 |                                                                      |
| `taskTemplate`, `taskTemplateLabel` | `tracker/tasks/templates`         |                                                                      |
| `task`                              | `tracker/tasks`                   | `tasks/{cascade,purge,trash,reports}` (own repos), `search`, `saved` |
| `taskEvent`, `taskComment`          | `tasks/history`, `tasks/comments` | `search` (`taskComment`, own repository, reads only)                 |
| `taskWatcher`                       | `tasks/watchers`                  |                                                                      |
| `taskAttachment`                    | `tasks/attachments`               | nested selects: the count of a task, the unused files of `cleanup`   |
| `taskLink`                          | `tasks/links`                     | `tasks/linking`: the routes and the rules                            |
| `file`                              | `platform/files` (and `cleanup`)  | nested selects of avatars, of icons and of attachments               |
| `timeEntry`                         | `tracker/time-entries`            | `TasksReadService`, `analytics`, `time-report`: the sums.            |
| `taskTimer`                         | `tracker/task-timers`             |                                                                      |

`tracker/text-images` reads the texts of `task`, `taskComment`, `project` and `taskTemplate` (own
repository, reads only).
