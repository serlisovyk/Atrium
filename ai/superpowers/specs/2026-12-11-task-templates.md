# Task templates

Spec for MY-536: the task templates of a project. No web UI yet.

## Templates of a project

`GET`, `POST` on `/api/v1/workspaces/:slug/projects/:key/task-templates`; `PATCH`, `DELETE` on
`.../task-templates/:id`.

- A template is
  `{ id, name, titlePrefix, description, labelIds, priority, estimateMinutes, points }`. `name` is
  trimmed, 1 to 60 characters, unique in the project without regard to case: `409` `CONFLICT` with
  `details: { "name": "NAME_TAKEN" }`; another project may use the same name. `titlePrefix` is
  trimmed, up to 50 characters, empty by default. `description` is markdown, as the description of a
  task. `priority`, `estimateMinutes` and `points` follow the rules of the same fields of a task
  (`priority` defaults to `none`, the other two to `null`). `labelIds` are labels of this project,
  ascending, repeated ids count once, at most 100, none by default.
- `GET` lists the templates by name (case-insensitive), then id: `{ templates }`, for everyone who
  can open the project, an archived one too.
- `POST` (`{ name, titlePrefix?, description?, labelIds?, priority?, estimateMinutes?, points? }`)
  answers `201` `{ template }`. `PATCH` (the same fields, all optional, at least one; `labelIds`
  replaces the whole set) answers `200` `{ template }`. `DELETE` answers `204`. Writes are for an
  `owner` and an `admin`; a `member` and a guest get `403` `FORBIDDEN`.
- A label id that is not a label of the project is `400` `VALIDATION_FAILED` with
  `details: { "labelIds": "INVALID" }`; nothing is stored.
- Deleting a label takes it off every template that had it, silently.
- `400` `VALIDATION_FAILED` for a bad field or path parameter (an empty `PATCH` too); `401` without
  a token; `404` for a missing or foreign workspace, a project the caller may not see, or a template
  that is not in the project: the same answer for all; `409` `PROJECT_ARCHIVED` for a write on an
  archived project.

## A task from a template

`POST .../task-templates/:id/tasks` answers `201` `{ task }`, for an `owner`, an `admin` and a
`member`, as `POST .../tasks` does; a guest gets `403`.

- The body is
  `{ title, description?, labelIds?, priority?, estimateMinutes?, points?, assigneeId?, dueDate?, statusId?, sprintId?, parentId? }`:
  the fields of `POST .../tasks`, but without defaults, so an absent field is the template's. A
  field that is sent wins over the template, `null` and `[]` included (`estimateMinutes: null`
  clears the template's estimate).
- The title is the template's `titlePrefix`, a space and the sent `title` (just the title when the
  prefix is empty): the template "Bug" with the prefix `Bug:` and the title `Login fails` gives
  `Bug: Login fails`. A title over 200 characters after joining is `400` `VALIDATION_FAILED` with
  `details: { "title": "TOO_LONG" }`.
- The fields of the template that the task takes are `description`, `labelIds`, `priority`,
  `estimateMinutes`, `points`. Everything else (status, assignee, due date, sprint, parent) is the
  request's and works as in `POST .../tasks`, errors included: a template with `points` and a
  `parentId` in the request is `422` `NOT_FOR_SUBTASK` unless the request sends `points: null`.
- A label id in the request that is not a label of the project is `400` `labelIds: INVALID`; no task
  is created.
- `404` for a template that is not in the project, `409` `PROJECT_ARCHIVED` for an archived project;
  the rest as `POST .../tasks`.
- The task is made by the same path as `POST .../tasks`: history event `created`, `task:created`.
  When it has labels, they are set right after it, as `PATCH .../tasks/:number` with `labelIds`
  does: a second event `labels_changed` and a `task:updated`.

## New project

`copyStatusesFrom` copies the statuses and the labels only: the templates are not copied.

## Not in this change

Realtime events for the templates, a limit on their number, the web UI, `labelIds` in
`POST .../tasks`.
