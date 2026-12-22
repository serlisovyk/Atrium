# Status settings

**Goal:** MY-500: the statuses section of the project settings and the copy of statuses in the
create project dialog. Behavior: the spec of the same name. The API it builds on is merged (MY-497)
and so is the settings page (MY-495); no API change is needed.

## Author's decisions (2026-12-08, final)

- Statuses are reordered with «вверх» / «вниз» buttons (keyboard works); drag-and-drop comes with
  the board (MY-505).

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- **A feature of its own, `features/statuses`**, holds the management: the service (`create`,
  `update`, `move`, `remove`), the mutations, the section and its dialogs. The reading stays where
  it is: `useStatusesQuery` and `listStatuses` are in `features/tasks`, which also needs them for
  the task list and the create dialog; moving them would touch the files MY-502 changes and add
  nothing. `statuses` imports `useStatusesQuery` and `useTasksQuery` (the task count of the delete
  dialog) from `@features/tasks`; `tasks` never imports `statuses`, so there is no cycle. The
  mutations invalidate `API_QUERY_KEYS.projectStatuses` (and the task list on delete, where tasks
  move).
- **The page composes:** `ProjectSettingsPage` renders `ProjectStatusesSection` between the details
  and the guests. The section reads the project of the page through `useProject` of `projects` (now
  exported).
- **Forms:** the add and edit dialog is one `Form` over `statusFormSchema` (the create schema of
  `@atrium/shared` with its colour default dropped), fields in `constants/` with `select` options
  for colours and categories (`statuses.options.color.*`, `statuses.options.category.*`). The delete
  dialog is a `Form` too: its `moveTo` select is built from the other statuses, a status without
  tasks has no field and sends no `moveTo`.
- **Reorder:** `afterId` is the id of the row two above for «Вгору» (`null` for the second row) and
  of the next row for «Вниз». No optimistic update: the invalidated list refetches and the row keeps
  its key, so focus stays on the button.
- **Colours:** eight tokens `--color-status-<name>` with `light-dark()`, checked 3:1 against the
  three surfaces by `tokens.spec.ts`; a swatch component uses `data-color`.
- **Error message:** `FORM_ERROR_KIND` gets `STATUS_REQUIRED` (mapped from
  `ERROR_CODE.STATUS_REQUIRED`), the text in `errors.form.*` in both languages.
- **Create project:** the form fields are built from the workspace projects
  (`buildCreateProjectFields`, like `buildCreateTaskFields`); `copyStatusesFrom` joins the form
  schema as a string (`''` = the default set) and `useCreateProject` drops the empty value before
  the request.
- **Test stub:** `stubStatusesApi` (`features/statuses/testing`) keeps a mutable list over
  `stubTasksApi`, which answers everything else; it reuses the status fixtures of `tasks/testing`.

## Shared files

Locale files `uk` / `en`, `shared/forms` (error kind), `ui` tokens, `features/tasks/index.ts` (two
more exports), `ProjectSettingsPage`, `ai/map/web.md`, `README.md`: focused edits, expect trivial
conflicts with MY-502.

## Tasks

Commits on `my-500-status-settings`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Colour tokens.** Test first: the status colours pass 3:1 on every surface (`feat:`).
3. **The list.** Test first: the statuses in order with colour and category, skeleton, load error,
   an archived project without buttons. Then service, queries, section, rows, locales (`feat:`).
4. **Add and edit.** Test first: the dialogs, validation, the request bodies, `STATUS_REQUIRED`
   (`feat:`).
5. **Reorder.** Test first: up and down send the right `afterId`, the edges are disabled (`feat:`).
6. **Delete.** Test first: no tasks deletes at once, tasks ask where to move them, the `moveTo` is
   sent, the invariant error stays in the dialog (`feat:`).
7. **Copy at creation.** Test first: the select lists the projects, archived included; the choice is
   sent as `copyStatusesFrom`; the default sends nothing (`feat:`).
8. **Docs.** `ai/map/web.md`, `README.md` (`docs:`).

## Verification

The checks of `AGENTS.md`, and the browser on a throwaway API as owner and admin: add «QA» (in
progress) between Review and Done, rename it, move it up and down, delete it moving its tasks,
delete the last done status (the invariant message), create a project copying the statuses of
another and of an archived one; desktop and 390 px, keyboard and mouse, both themes.
