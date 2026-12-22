# Task templates

**Goal:** MY-536: the task templates of a project (CRUD for an owner and an admin) and a task made
from a template in one request. Behavior is in `../specs/2026-12-11-task-templates.md`.

**Decisions:** `task-labels`, `model-owner-services`, `api-subfeatures-in-the-parent-folder`,
`zod-schemas-in-shared-package`, `prisma-orm`.

## Author's answers (issue, 2026-12-07)

1. Templates are needed and live in the project.
2. Managing is for an owner and an admin; making a task from a template is for everyone who may
   create tasks.
3. A task field from the request wins over the template's; an archived project is `409`; a deleted
   label just disappears from the template; the templates are not copied with the settings of
   another project.

## Choices made in this plan

- **Module.** `tracker/task-templates`, the owner of the models `taskTemplate` and
  `taskTemplateLabel` (`TaskTemplatesModule`, `TaskTemplatesService`).
- **Labels of a template** are a join table `task_template_labels` with `ON DELETE CASCADE` on both
  sides, like `task_labels`: a deleted label leaves the template with no code in `LabelsService`.
  Ids are validated through `LabelsService.areInProject`.
- **Name uniqueness** as the labels: `name_key` (lower-cased) with `UNIQUE (project_id, name_key)`,
  `NAME_TAKEN`.
- **Route of "create a task from a template":** `POST .../task-templates/:id/tasks`, a sub-resource
  of the template, not `POST .../tasks?templateId=`: the body differs from the plain create (no
  defaults, so an absent field can be told from a sent one), and a separate route has its own schema
  and OpenAPI entry.
- **Title prefix** is stored trimmed and joined to the title with one space; it carries its own
  punctuation (`Bug:`). The joined title is checked against the 200-character limit by the module
  (the tasks module takes an already validated request).
- **Merge** is `{ ...template fields, ...sent fields }` over the five template fields; a sent `null`
  or `[]` wins.
- **The tasks module is not changed** except that `TasksModule` exports `TasksService` (one line),
  so a task is made by `TasksService.create` with a merged request. `create` takes no `labelIds`, so
  the labels are set after it by `TasksService.update(..., { labelIds })`: it needs no change, and
  the labels are validated before the task is made so that a bad id leaves no task. The price is two
  history events and two realtime events for a task with labels (`created`, `labels_changed`) and a
  gap between them; adding `labelIds` to `POST .../tasks` would remove it.
- **Roles:** `TASK_TEMPLATE_MANAGER_ROLES` (owner, admin) and `TASK_TEMPLATE_CREATOR_ROLES` (owner,
  admin, member, the set of `TASK_EDITOR_ROLES`; the modules do not import each other's constants)
  in the module's constants.
- **Reads** are for everyone who can open the project (`findVisible`), like the labels.
- **No realtime events** for the templates: they are project settings read on demand.

## Changes

- `packages/shared`: topic `task-templates` (constants, schemas, types); `taskTitleSchema`,
  `taskDescriptionSchema`, `taskEstimateSchema` and `taskPointsSchema` exported from the tasks
  schemas, and `TASK_TITLE_MAX_LENGTH` from the package, for reuse.
- `apps/api`: Prisma models `TaskTemplate`, `TaskTemplateLabel` and two migrations; module
  `task-templates` (controller, service, create-task service, swagger, dto, utils); `TasksModule`
  exports `TasksService`; `TrackerModule` imports the new module; the fake Prisma gets the two
  models.
- Docs: `README.md`, `ai/map/api/` (folders, models).

## Commits (each with its test, written first and seen red)

1. `docs:` this plan and the spec.
2. `feat:` task templates of a project and a task made from one: shared contract, models and
   migrations, the module (CRUD and the route that makes a task), e2e, unit and integration tests.
   One commit: the route of the task shares the service, the controller and the contract with the
   CRUD.
3. `docs:` README and maps.

## Verification

The six checks of `AGENTS.md`; the integration suite on my own containers (a deleted label leaves
the template; the cascade); by hand against my own server with curl: the issue's «Готово когда», the
override, roles, an archived project, a foreign workspace, validation, no token, deleting a label
that is in a template.
