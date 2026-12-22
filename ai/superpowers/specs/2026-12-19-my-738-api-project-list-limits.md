# Limits on the small lists of a project

**Behavior change (API contract and error texts of the web app).** Five lists of a project are
served whole, so `ai/rules/database.md` (Queries) wants the API to cap them on write with a named
constant. Author's decisions (2026-12-19): the limits below, sprints counted all together, completed
ones included.

## API

| Route                                         | Limit per project | Constant                         | Error code             |
| --------------------------------------------- | ----------------- | -------------------------------- | ---------------------- |
| `POST /workspaces/:slug/projects/:key/labels` | 100               | `LABELS_PER_PROJECT_MAX`         | `LABELS_LIMIT`         |
| `POST …/statuses`                             | 50                | `STATUSES_PER_PROJECT_MAX`       | `STATUSES_LIMIT`       |
| `POST …/sprints`                              | 200               | `SPRINTS_PER_PROJECT_MAX`        | `SPRINTS_LIMIT`        |
| `POST …/task-templates`                       | 100               | `TASK_TEMPLATES_PER_PROJECT_MAX` | `TASK_TEMPLATES_LIMIT` |
| `POST …/guests`                               | 50                | `PROJECT_GUESTS_MAX`             | `PROJECT_GUESTS_LIMIT` |

- A create that would be the limit plus one is `409` with the code of its row and the error envelope
  as `TASK_LINKS_LIMIT`; nothing is saved, no event is sent. The last one under the limit is `201`.
- Rows of another project never count. Access is checked first: a project of someone else, or one
  that does not exist, is `404` as before, `401` without a token, `403` for a role that cannot
  write.
- Deleting a row frees a place at once. Reads, updates and the copying of a project's labels,
  statuses and templates into a new project are not limited (the source holds at most the limit).

## Web

- A form that gets one of these codes shows its text under the form, in `uk` and `en`: labels «У
  проєкті вже максимум міток», statuses «…статусів», sprints «…спринтів», templates «…шаблонів
  задач», guests «…гостей» (the English texts say the same: "The project has the most labels it can
  have").
