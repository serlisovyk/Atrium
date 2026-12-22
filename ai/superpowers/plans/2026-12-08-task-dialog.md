# The task dialog at its own address

**Goal:** MY-502: the route `projects/$key/tasks/$number` and the dialog of a task: the fields,
markdown description, subtasks, delete, roles. Behavior: the spec of the same name. Builds on MY-501
(list, create dialog, estimate parser) and MY-498 (tasks API). No API change.

## Author's decisions (2026-12-07, 2026-12-08, final)

- The description is a textarea with a «Перегляд» mode, rendered by `react-markdown` with no raw
  HTML; CodeMirror replaces the textarea in phase 5; documents and chat take the same renderer.
- The route `projects/$key/tasks/$number` is a child of the project page; the dialog is drawn in its
  `Outlet`, so a direct link and a click give the same screen.
- The markdown component lives in `apps/web/src/shared/markdown` (`packages/ui` gets no new
  dependency).

Nothing is left to decide in the plan; no stop for approval.

## Choices made in this plan

- **Route tree.** The project page becomes a pathless layout `$key/_project` (the `ProjectPage`,
  with an `Outlet` in `ProjectScreen`); `index` and `tasks.$number` are its children, `settings`
  stays a sibling. The settings page does not draw the project page, as today. `useOpenProject`
  reads the layout route.
- **Where the task comes from.** From the list query of the project (`useTasksQuery`), which the
  page behind already loads and every mutation invalidates: one cache, no second copy.
  `GET .../tasks/:number` is not called. An unknown number is a loaded list with no such task. The
  subtasks are the tasks with `parentId`.
- **Close.** `TaskDialog` is open while the route is mounted. Closing (Escape, the button) goes back
  in the history when there is an entry to go back to, otherwise it navigates to the project page
  with `replace`. Task-to-task links replace the entry. Focus: the native `<dialog>` restores it on
  `close()`; a back that unmounts the dialog is covered by focusing the element that was focused
  before the dialog opened.
- **Form.** One `Form` over `updateTaskFormSchema` (the create schema plus `description`), so the
  fields are config-driven (`buildTaskFields`). `shared/forms` grows a field type `markdown` (a
  `MarkdownField`: a text area of `@atrium/ui` plus the preview of `shared/markdown`) and
  `isDisabled` on a field config; a form with every field disabled has no submit button.
  `toUpdateTaskRequest` sends only the changed fields. The form is keyed by `updatedAt`, so a saved
  task resets its defaults.
- **Text area.** `@atrium/ui` gets `TextareaField` (as `TextField`, knows no form library or i18n).
- **Markdown.** `shared/markdown` exports `Markdown`: `react-markdown` with no `rehype-raw`; the `a`
  renderer adds `target="_blank"` and `rel="noopener noreferrer"`. A decision record fixes it as the
  one renderer.
- **Subtasks.** The quick form is a `Form` with one `title` field posting `parentId`. Progress is
  `subtaskProgress` of the parent.
- **Delete.** `tasksService.remove`, a `ConfirmDialog`; the mutation invalidates the list.
- **Roles.** `getTaskAccess(role, userId, task, isArchived)` is a pure util: `canEdit`,
  `canChangeStatus`, `canDelete`, `canAddSubtask`. The status and assignee options of the create
  dialog are reused (`useCreateTaskOptions`).

## Tasks

Commits on `my-502-task-dialog`; each with its tests written first and seen red.

1. **Docs.** This plan and the spec (`docs:`).
2. **Markdown.** Test first: `<script>` and raw HTML render as text, links get `rel` and `target`,
   lists and code render. Then `react-markdown` and `Markdown` (`feat:`).
3. **Route and read-only dialog.** Test first: a direct link opens the dialog over the project page,
   a row links to it, Escape and back close it, an unknown number says «Задачу не знайдено». Then
   the route layout, `TaskDialog`, the rows as links (`feat:`).
4. **Edit.** Test first: each field saves, only changed fields are sent, the estimate errors, the
   markdown preview, a guest edits only the status of their own task, an archived project is
   read-only. Then `TextareaField`, the `markdown` field, `isDisabled`, the form, the update
   mutation (`feat:`).
5. **Subtasks and delete.** Test first: add a subtask, progress, the link to the subtask and back to
   the parent, delete with confirmation and the subtask warning, the roles. Then the subtasks block
   and the delete (`feat:`).
6. **Docs.** Map, decision record, README line (`docs:`).
