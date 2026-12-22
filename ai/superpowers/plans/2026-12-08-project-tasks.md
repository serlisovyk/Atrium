# Creating tasks and the temporary task list

**Goal:** MY-501: the `tasks` feature of the web app: a create dialog (button and the key `C`) and a
temporary list of the tasks of a project, grouped by status. Behavior: the spec of the same name.
The API it builds on is merged (MY-497, MY-498), and so are the project page and its settings
(MY-494, MY-495).

## Author's decisions (2026-12-08, final)

- The hot key `C` is in the common list of keys (`features/shortcuts`, shown in the `?` dialog and
  on `/account/shortcuts`). It works on a project page only, not in an archived project, not for a
  guest. Elsewhere it is muted or hidden, as the other workspace-only keys
  (`getShortcutVisibility`).
- An estimate that is not a multiple of 15 minutes (`1h 10m`) is the error «Крок — 15 хвилин»; no
  rounding.
- The list groups tasks by status, in the order of the project's statuses, the newest task at the
  bottom of a group; the default status is the first one of the project (To do).

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- **Status on create.** The API put a new task in the first status of a new-task category, which in
  a default project is Backlog, not To do, and `createTaskRequestSchema` had no `statusId`. The
  author's decision names To do as the default (and the first status of the project), so
  `createTaskRequestSchema` gets an optional `statusId`: without it the API keeps its default, with
  it the task goes into that status (a status of another project or an unknown one is `400`
  `INVALID` on `statusId`, as in an update; a `done` or `canceled` status sets `closedAt`). The
  dialog chooses the first status of the category `unstarted` (the first status when there is none)
  and the create mutation is one `POST` with the `statusId`. This reads «first status of the project
  (To do)» as «To do», the acceptance criterion of the issue.
- **Statuses and members.** `tasksService` also reads the statuses of a project (`listStatuses`),
  until a statuses feature exists. The assignees come from `useMembersQuery` of `features/members`,
  without guests (a guest can be an assignee for the API only once added to the project; the dialog
  does not offer that).
- **Form.** A `Form` over `createTaskFormSchema` (all values are strings: the form schema takes the
  same type in and out). Its fields are built from the statuses and the members
  (`buildCreateTaskFields`, as `buildInviteFields`). `shared/forms` grows two things: the field type
  `date`, and a select option may carry a literal `text` instead of an i18n key (a status name, a
  person). `toCreateTaskRequest` turns the values into the request (`''` assignee and deadline
  become `null`, the estimate is parsed).
- **Estimate.** `parseEstimate` and `formatEstimate` are pure functions of the feature. The parser
  accepts `h`, `m`, `г`, `хв` (any case, optional space) and returns minutes or an error code; the
  formatter takes the unit letters of the current language from i18n. The form schema maps the codes
  to field error codes; a new `FIELD_ERROR_CODE.ESTIMATE_STEP` carries «Крок — 15 хвилин».
- **Open state.** The dialog is open through a small Zustand store of the feature
  (`useCreateTaskStore`): the button, the key `C` and the dialog share it, and the button closes it
  when it unmounts, so a task page left with the dialog open does not reopen it. The button is
  mounted by `ProjectScreen` for an active project and hides itself for a guest.
- **The key `C`.** A new shortcut `newTask` (a new action kind and the group `tasks`);
  `getShortcutVisibility` takes the open project too: a guest hides it, no active project mutes it.
  `features/projects` exports `useOpenProject` (the project of the open project page, `undefined`
  elsewhere, also on the settings page). `ShortcutsGroup` shows the note «На сторінці проєкту» for
  it instead of «У просторі».
- **List.** `TaskList` composes `useProjectTasks` (tasks, statuses, members into groups),
  `TaskGroup` and `TaskRow`; `TaskRowSkeleton` is the placeholder. The members are not needed to
  draw a row: an assignee that is not found shows no avatar.
- **Keys and routes.** `API_QUERY_KEYS.projectTasks`, `projectStatuses` (under `project`),
  `API_ROUTES.projectTasks`, `projectStatuses`. The create mutation invalidates the task list.
- **Page.** `ProjectScreen` replaces its empty state with `TaskList` and adds the button; the text
  «Задачі з'являться тут» moves to `tasks.empty.title`.

## Shared files

Locale files `uk` / `en`, `ROUTES` is not touched, `ai/map/web.md`, `README.md`, the two indexes:
focused edits, expect trivial conflicts. `packages/shared` gets one field error code. The list rows
of members, invites, audit and admin users (MY-484), the router and `ContentColumn` (MY-483) are not
touched.

## Tasks

Commits on `my-501-project-tasks`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **API.** Test first: a task created with a `statusId` lands in it, one without keeps the default,
   a status of another project or an unknown one is `400`, a `done` status sets `closedAt`. Then the
   schema and the service (`feat:`).
3. **Estimate.** Test first: `parseEstimate` (hours, minutes, both languages, the step, the bounds,
   garbage), `formatEstimate`, the form schema errors. Then the utils, the schema, `ESTIMATE_STEP`
   and its two texts (`feat:`).
4. **List.** Test first: the project page shows the groups in status order, the row, the skeleton,
   the empty state, the error with a retry, the guest and the archived project see the list. Then
   service, keys, queries, components, locales, the page change (`feat:`).
5. **Create.** Test first: the button for a member, none for a guest or in an archive; the dialog
   creates `WEB-1` with «1г 30хв» into To do; the step error; another status; the server failure.
   Then the form fields in `shared/forms`, the schema, the hooks, the store, the dialog (`feat:`).
6. **The key C.** Test first: the key opens the dialog on an active project page and does nothing
   for a guest, in an archive, elsewhere; the list shows it muted or hidden. Then the shortcut, the
   visibility, the note (`feat:`).
7. **Docs.** `README.md`, `ai/map/web.md`, the two indexes (`docs:`).

## Verification

The checks of `AGENTS.md`, and the browser on a throwaway API as a member (`WEB-1` with «1г 30хв» in
To do), a guest and an archived project, the key `C` in all those places; desktop and 390 px,
keyboard and mouse, both themes.
