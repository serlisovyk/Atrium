# Task templates in the web app

**Goal:** MY-537: the settings section «Шаблони», the field «Шаблон» of the create dialog and «З
шаблону…» in the column menu. Behavior: the spec of the same name. No change to `apps/api` or
`packages/shared`.

## Author's decisions

None for this task; nothing is left to decide in the plan, no stop for approval. Two points of the
issue were open to reading and are chosen below: what «З шаблону…» does, and what choosing a
template does to the form.

## Choices made in this plan

- **Where it lives.** The read of the templates and the creating of a task from one belong to
  `features/tasks` (the create dialog and the board use them); the settings section with the add,
  change and delete is the new `features/task-templates`, which imports `tasks` and `labels` and is
  imported by the settings page only. This is the shape of statuses (`tasks` reads, `statuses`
  manages) and keeps `tasks` free of an import cycle: the form of a template needs the estimate
  parser, the priority and points options of `tasks`. Both use the key `projectTaskTemplates`; the
  manage mutations invalidate it, the label delete invalidates it too (the API drops the label from
  the templates).
- **Labels in a form: a new field type `multiselect` in `shared/forms`.** The task dialog saves its
  labels on every change, outside `Form` (decision of the label picker plan). A template form and
  the create form save on submit, so the labels are one value of the form: `useFormController`
  returns `control`, and a field of type `multiselect` is a `useController` over the existing
  `MultiSelectField` (options `{ value, text, color? }`, `max`, generic texts under
  `forms.multiSelect`). A feature does not render its own input inside a form; this is the case «a
  new field type is a new `case` of `FormField`».
- **The template select is outside `Form`** (a `SelectField` above it) and the form below it is
  keyed by the chosen template: choosing one remounts `Form` with the template's values as
  `defaultValues`. `Form` owns its values (no feature sets them, `ai/rules/react/`), so a refill is
  a remount; the cost is that the typed title is lost, which the spec states. The template of the
  select is state of the dialog content; the status of the column stays because it comes from the
  store, not from the form.
- **«З шаблону…»** opens the same dialog as the plain plus, with the first template already chosen
  (a flag in the create-task store, `openFromTemplate(statusId)`), so the menu item is a shortcut
  into a filled form and the field «Шаблон» is where another template is picked. A menu with a
  second level was the alternative; the `Menu` of `ui` has none and it would be one more component
  for the same result.
- **Fields of the create form from a template:** the existing ones plus «Опис», «Мітки» and (sprints
  on) «Поінти», because those are what a template fills and the spec of the API takes them in one
  request. The plain form is left as it is: `POST .../tasks` takes neither labels nor a template.
  The prefix is not put in the title field (the API joins it); a line above the form says so.
- **Points need sprints on** in both forms, as the issue says; `CreateTaskButton` gets `hasSprints`
  from the project page (as `TaskList` does) and the settings section reads `useProject()`.
- **The prefix line is not a form hint.** `FormFieldHint` accepts only the `min` value (rule: a text
  with other variables is not a hint), so the prefix is a line above the form, shown by
  `CreateTaskForm` and tied to the title field by `aria-describedby`.
- **The choice is an id, the template is read from the query.** `useTemplateChoice` holds only the
  picked id (server data is not copied into state) and settles the preset of «З шаблону…» once while
  rendering, so a refetch cannot switch the template. A new open action (a counter in the store) is
  the `key` of the dialog content, so it starts clean. `CreateTaskForm` is one component with an
  optional template and renders one `Form` with the template schema: the template (or its absence)
  only picks the default values, the fields and the submit above the JSX. When the template is
  deleted meanwhile the same instance falls back to the plain fields with the typed values and the
  general error kept.
- **Labels that were deleted after the form opened** are filtered out of the request by the
  submitting hooks (the form cannot show such a chip, so it could never be removed by hand); an
  `INVALID` from the API still shows at the labels field.
- **`FormFieldBaseConfig`** is the config without `normalize` and `suggestFrom`: the builders of the
  shared fields return it, so they fit a form with more values; `FormFieldConfig` extends it. Method
  signatures would hide the mismatch and are not used.
- **Focus.** `FormFieldBaseConfig` has `autoFocus` (rendered as `data-autofocus`) and `describedBy`
  (as `aria-describedby`), and every field kind renders both; the title takes the focus of the
  dialog, the select only when the dialog opens from a template.
- **The templates section depends on the templates only:** labels give its chips, and a failed load
  of the labels leaves the chips out instead of adding a second retry.
- **No duplication.** `features/labels` exports `keepKnownLabelIds`, `toLabelOptions` and
  `useKnownLabelIds`; `features/tasks` exports the estimate, points and labels field builders, the
  `labelIds` and `points` schema parts and `toEstimateAndPointsValues`, which the template form
  reuses.
- **Live updates.** A label event refreshes the templates too; the API has no template events, so
  they do not refresh live.
- **Stubs for the tests:** `stubTasksApi` handles the templates (`GET`, `POST`, `PATCH`, `DELETE`
  under `task-templates` and the task from a template) over one state, because the create dialog and
  the settings section are tested against the same data; the handler lives in
  `tasks/testing/stub-task-templates.ts`, like the feed one.

## Tasks (commits on the branch)

1. `docs:` this spec and plan (one commit, before any code).
2. `feat:` the `multiselect` field type of `shared/forms`. Test first: a case in `form.spec.tsx`
   (choose two options, remove one, submit sends the array, `max`, a field error shown and focused)
   seen red.
3. `feat:` templates in the create dialog: `API_ROUTES` and `API_QUERY_KEYS`, the service and
   queries in `tasks`, the stub, the form schema, the store flag and counter,
   `toTemplateTaskFormValues` and `toCreateTaskFromTemplateRequest` (specs first), the select and
   the from-template form, locale keys. Test first: the cases of `create-task-button.spec.tsx` (no
   select without templates, choosing fills the fields, an edit after the choice is sent, points
   hidden without sprints, prefix line, label error at the field, the single request, the focus, a
   deleted template).
4. `feat:` the section «Шаблони»: the `task-templates` feature (service, queries, form, controls,
   list), the page, locale keys, the label delete invalidation. Test first:
   `project-task-templates-section.spec.tsx` (list, create, change, delete with a confirmation,
   taken name, points only with sprints, archive read-only, errors) and the page spec (the section
   for owner and admin, not for a member).
5. `feat:` the plus of a column as a menu with «З шаблону…» (the `board-column` spec first: the
   menu, the keyboard, a template deleted meanwhile).
6. `docs:` `README.md`, `ai/map/web/features.md`.

## Verification

The checks of `AGENTS.md`, then by hand in the browser against my own API on port 3137 and the web
app on 5137: an admin creates the template «Баг» (prefix `Баг:`, label `bug`, priority high) in the
settings; a member opens the plus of the «To do» column, picks «З шаблону…», sees the filled form,
edits the description, creates the task and finds it in the column with the label and the priority;
the same from the button and the field «Шаблон»; desktop and 390 px, keyboard and mouse, light and
dark; an archived project; a taken name; a label deleted in another tab.
