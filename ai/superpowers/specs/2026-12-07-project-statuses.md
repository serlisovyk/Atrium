# Project statuses

Spec for MY-497: the statuses of a project in the API. Intent is in `2026-12-07-tasks-design.md`
("Statuses"); tasks that hold a status, the board and labels are later issues.

## The status

A status belongs to one project and is a column of its board. It has `id`, `name`, `color` and
`category`; its position is the order of the list, the rank behind it is never sent
(`2026-12-07-own-fractional-ranks`).

- `name`: trimmed, 1 to 50 characters; renameable, not unique.
- `category`: `backlog`, `unstarted`, `started`, `done` or `canceled`. The first three are _open_.
- `color`: a palette key: `gray`, `blue`, `green`, `yellow`, `orange`, `red`, `purple`, `pink`.
- Deleting a project deletes its statuses.

## The default set

A new project gets six statuses, in this order: Backlog (`backlog`, gray), To do (`unstarted`,
blue), In progress (`started`, yellow), Review (`started`, purple), Done (`done`, green), Canceled
(`canceled`, red). The names are stored in English and renamed like any other.

## Copying at creation

`POST .../projects` takes an optional `copyStatusesFrom`: the key of another project of the same
workspace, an archived one too. The new project gets that project's statuses (name, colour,
category, order) instead of the default set; nothing else is copied.

- A key that is malformed, unknown, or of another workspace is `400` `VALIDATION_FAILED` with
  `details: { copyStatusesFrom: "INVALID" }`, and no project is stored. The three cases answer
  alike.

## Routes

All under `/api/v1/workspaces/:slug/projects/:key/statuses`; `:key` is validated like on the project
routes (`400` when malformed). A project that does not exist, one of another workspace, and one a
guest was not added to are the same `404`, a stranger to the workspace gets `404`, no token `401`.

- `GET`: owner, admin, member and a guest added to the project (anyone who can open the project).
  `200` `{ statuses }` in board order. Works on an archived project.
- `POST`: owner and admin; a member or a guest gets `403`. Body `{ name, category, color? }`
  (`color` defaults to `gray`). `201` `{ status }`, placed last.
- `PATCH /:id`: owner and admin. Body `{ name?, color?, category? }`, at least one. `200`
  `{ status }`.
- `PATCH /:id/position`: owner and admin. Body `{ afterId }`: the id of the status the moved one
  goes after, or `null` to put it first. `200` `{ status }`. The server computes the rank between
  the new neighbours. An `afterId` that is the status itself or not a status of this project is
  `400` with `details: { afterId: "INVALID" }`.
- `DELETE /:id?moveTo=<id>`: owner and admin. `204`. `moveTo` is optional while tasks do not exist:
  it is the status that takes the tasks of the deleted one (the tasks issue makes it required when
  the status holds tasks). A `moveTo` that is the status itself or not a status of this project is
  `400` with `details: { moveTo: "INVALID" }`.
- A status id that is not in this project (another project, another workspace, unknown) is `404`.
- Every write on an archived project is `409` with the code `PROJECT_ARCHIVED` (the project lookup
  for writing of MY-492), before the status is looked up.

## The invariant

A project always has at least one open status (`backlog`, `unstarted`, `started`) and at least one
`done` status; `canceled` counts for neither. A `PATCH` that changes the category and a `DELETE`
that would leave the project without either answer `409` with the code `STATUS_REQUIRED`, and
nothing changes. Creating and moving never break it.

## Not in this change

Tasks and moving them on delete, labels, audit events (statuses do not go to the audit log), a limit
on the number of statuses, the web screens.
