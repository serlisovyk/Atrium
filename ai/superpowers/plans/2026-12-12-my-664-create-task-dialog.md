# Create-task dialog with every property

**Goal:** MY-664. Behavior is in `../specs/2026-12-12-my-664-create-task-dialog.md`. Rules:
`api.md`, `security/` (labels of this project only), `react/forms-and-ui-state.md`, `css.md`.
Decisions: `own-components-and-css-modules`, `events-invalidate-the-cache`.

## Author's answers (issue, 2026-12-12)

- Labels on create: extend the contract. `labelIds` in `createTaskRequestSchema`; the API checks
  that the labels are of this project, as `PATCH` does; one request; API integration tests are
  required.
- The dialog stays wide (MY-658). A large title; the description with «Редагувати / Перегляд», edit
  first; the properties are a row of chips. A chip shows the value and opens a popover with the same
  field as in the forms (a select, `DateField`, `ComboboxField` for the estimate). Chips wrap on 390
  px.
- No «Створити ще одну»: `Ctrl+Enter` creates the task and closes the dialog.

## Choices made in this plan

- **API.** `TasksRelationsService.replaceLabels` returns the saved ids; a new `addLabels` (nothing
  for an empty list) returns the `{ labelId }` rows that `TASK_SELECT` would hold, and
  `TasksService.create` calls it in its transaction after the insert, so an invalid label rolls the
  whole task back and the one check stays in `replaceLabels`. No history row for the labels: the
  task is born with them. The template endpoint is not touched.
- **One chip, not a copy of the task panel.** The panel of MY-662 saves each field alone, so its
  controls are bound to a task. The create dialog is a `Form`, so the chip is a layer of
  `shared/forms`: a field config gets `variant: 'chip' | 'title'`. `Form` renders the chip fields in
  one wrapping row, and `FormField` draws a chip field as a `PopoverChip` (new, `@atrium/ui`)
  holding the normal field. The value text of a chip comes from one util (`toChipValueText`: the
  option text of a select, the date, the labels joined, the typed estimate), the value from
  `useWatch`. Nothing of the control code is copied.
- **`PopoverChip` (ui).** A button with `popovertarget` and a `popover="auto"` panel placed by
  `usePopoverPlacement`, like `Menu` and the project description. A `change` of a `<select>` in the
  panel closes it. Nested popovers (`DateField`, `MultiSelectField`) work because the panel is their
  ancestor.
- **`TextField` variant `title`:** large, borderless, label visually hidden.
- **One form for both paths.** Without a template the form already used the template values; they
  get `sprintId` and the form always loads the labels (and the sprints with sprints on).
  `toCreateTaskRequest` takes these values, so the template request builder is deleted and both
  endpoints get the same body. `toCreateSubtaskRequest` builds from the same defaults.
  `useCreateTask` drops unknown labels and refreshes them on `INVALID` like the template hook does.
  `buildNewTaskFields` (the old `buildTemplateTaskFields`, renamed) builds the fields of both ways,
  with `buildSprintField` shared with the task fields; `useCreateTaskOptions` loads the statuses,
  assignees, labels and sprints for the form. The deadline text of a chip and of the task views is
  one `formatCalendarDate` in `shared/utils`.
- **`Ctrl+Enter`:** `isSendShortcut` of `shared/forms` accepts an `input` as well as a `textarea`,
  so the title submits too.

## Tasks (one commit each)

1. Spec and plan: this commit.
2. **API and contract** (`feat:`): the schema (spec first), `addLabels`, `create`; unit and
   integration tests: labels saved and answered, duplicates once, another project or an unknown id
   `400` and nothing created, no extra history row, `task:created` carries the labels, guest `403`.
3. **Web** (`feat:`): `PopoverChip` and the `TextField` variant (specs), the chip layer of
   `shared/forms` (spec of `Form`), `toChipValueText`, the unified create form,
   `toCreateTaskRequest`, strings. Tests first: everything filled goes into one request; a template
   fills the fields; the status of a column; `Ctrl+Enter`; a guest; a failed label.
4. **Docs** (`docs:`): the maps of web, ui and forms, the README feature line if it is now wrong.

Checks: the commands of `AGENTS.md` per package, the API integration suite on a throwaway
PostgreSQL, the manual API check (labels: happy path, another project, an unknown id, none), the
browser at desktop and 390 px, both schemes.
