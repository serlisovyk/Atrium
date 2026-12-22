# Task dialog in two columns

**Goal:** MY-662. Behavior is in `../specs/2026-12-12-my-662-task-dialog-columns.md`. No change to
the API or to `packages/shared`. Rules: `react/server-state.md` (optimistic update),
`react/forms-and-ui-state.md`. Decisions: `events-invalidate-the-cache`,
`own-components-and-css-modules`.

## Author's answers (issue, 2026-12-12)

- Title: saved on blur or `Enter`. Description: opened by «Редагувати», saved on blur or
  `Ctrl+Enter`. `Escape` drops the edit in both.
- All fields are optimistic, like `useMoveCardMutation`: the field rolls back on an error and a
  toast shows.
- An unsaved description edit is saved silently when the dialog closes.
- A `task:*` event while a field is focused does not touch the field; the server value comes after
  blur.
- Left column flexible, right panel about 18rem on the surface background, no line; sections by
  headings and spacing; «Видалити задачу» at the bottom of the panel.
- Phone: one column, title, properties, description, subtasks, activity.

## Choices made in this plan

- **No `Form` any more.** Each property is its own control: `TaskProperty` picks
  `TaskSelectProperty` (`SelectField`) or `TaskTextProperty` (`TextField`) from the field config
  that `buildTaskFields` already returns (it now leaves out the title and the description).
  `TaskTitle` and `TaskDescription` are their own components.
- **One save path.** `useSaveTaskField` builds the form values of the task with one field replaced,
  checks them with `taskFormSchema`, and takes the diff from `toUpdateTaskRequest`: it yields
  exactly the changed field, so a property is always one `PATCH` with one field, and the parsing of
  points, estimate, deadline and the trimmed title stays in the code that has its tests. A server
  failure is a toast; a field error code comes back to the control.
- **`useTaskField`** is the state of one control: a `draft` (null when nothing is held),
  `value = draft ?? server`. Focus (`hold`) copies the server value into the draft, so a refetch
  cannot change what is on screen; a change edits the draft; a commit saves it and drops the draft
  once the answer is in (also after a failure, which shows the rolled-back value). A validation
  error keeps the draft and the message. `Escape` drops the draft. An effect cleanup commits what is
  still held when the control unmounts (closing the dialog, going back in history).
- **Optimistic mutation.** `useUpdateTaskMutation` itself becomes optimistic, in the pattern of
  `useMoveCardMutation`: `onMutate` cancels the list query, keeps its data and applies the request
  with `patchTask`; `onError` restores it; the `meta` refetch settles. Labels and the backlog move
  share the mutation, so they get the same rollback. The cache patched is the list under
  `projectTasks(slug, key)` (what the dialog reads); the board and the table refetch.
- **Header.** `Dialog` gets an optional `headerContent` between the title and the close button;
  `TaskDialog` puts `ParentTaskLink` there for a subtask.
- **Layout.** `TaskDetails` becomes the layout and keeps loading the options (statuses, members,
  sprints) with their error and skeleton. It is a grid: one column by default in the DOM order of
  the phone; from 48rem on, two columns `minmax(0, 1fr)` and a new token `--task-panel-width`
  (18rem), the panel spanning the rows of the left items. The body gets `data-autofocus` on the
  container (`tabIndex={-1}`) so the title is not focused on opening.
- **Description.** `TaskDescription` is a section with an h3 and the existing `SegmentedSwitch`; the
  textarea is labelled by the heading. The editor container handles blur (leaving it entirely saves,
  moving to the switch does not). `isSendShortcut` of `shared/forms` is exported for `Ctrl+Enter`;
  `useTranslateFieldError` too, for the messages.
- **Stale code removed:** `TaskDetails`'s `Form`, the `tasks.dialog.submit` text, the
  `TaskTime`/`TaskFeed` placement in `TaskDialogContent`.

## Tasks (one commit each)

1. Spec and plan: this commit.
2. **Optimistic update.** `patchTask` (unit), `useUpdateTaskMutation` with `onMutate` / `onError`.
   Tests first: the cache has the new value while the `PATCH` is held; an error restores the list.
3. **Save by field.** `useSaveTaskField`, `useTaskField`, `TaskSelectProperty`, `TaskTextProperty`,
   `TaskProperty`, `TaskTitle`, `TaskDescription`, the toast text, the stub's `holdUpdate`;
   `TaskDetails` renders them in the old single column without the button and the `Form`. Tests
   first (rewrite of `task-details.spec`): each property sends one `PATCH` with one field;
   optimistic value, then rollback and toast; title on blur and `Enter`; description on blur and
   `Ctrl+Enter`; `Escape`; unsaved edit on close; a `task:*` refetch leaves a focused field; guest;
   archive.
4. **Layout.** The two-column grid, the panel, the token, the `Dialog` `headerContent`, the parent
   link in the header, the autofocus target. Tests first: the dialog has the key and the parent link
   in its header; the panel holds the properties, labels, time and delete; the description and
   activity are outside it; DOM order for the phone.
5. **Docs.** `ai/map/web/features.md` (task dialog), `ai/map/packages.md` (`Dialog`, the token), the
   form rule (a property is saved on its own, not through `Form`).

## Verification

The six commands of `AGENTS.md`; by hand in the browser (desktop and 390 px, keyboard and mouse,
both schemes): every property saves at once; title and description edits with blur, `Enter`,
`Ctrl+Enter`, `Escape`; two tabs see the change; a guest and an archived project; a failed save (API
stopped) rolls back with a toast.
