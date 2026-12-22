# The task dialog at its own address

Spec for MY-502: a task opens in a dialog over its project page, at its own address. The routes the
dialog calls are in `2026-12-08-tasks.md`; the list behind it is in `2026-12-08-project-tasks.md`.
The web app only hides what a role cannot do; the API still answers `403`.

## The address

- `/workspaces/<slug>/projects/<KEY>/tasks/<n>` shows the project page with the dialog of task
  `<KEY>-<n>` over it. Opened by a link in a fresh tab or from the list, the page and the dialog are
  the same.
- A row of the list is a link to it: the title is the link and the whole row is its click area, so a
  task opens with the mouse and with the keyboard (Tab, Enter), and a link opens in a new tab.
- Escape and the close button close the dialog; the browser's back does too. The address returns to
  the project page and the focus returns to the row that was opened (a fresh load has no focus to
  restore). Going from a task to another (a subtask, the parent) replaces the address, so back and
  Escape always leave the dialog, never step through the tasks one by one.
- A number that has no task, or is not a number, shows the dialog «Задачу не знайдено». A key of a
  project that does not exist is the not-found page, as before.

## The dialog

The title is the key (`WEB-12`). The body has, in this order:

- the parent link «Підзадача <KEY>-<n>: <title>» for a subtask;
- the fields: «Назва», «Опис», «Статус», «Виконавець», «Пріоритет», «Дедлайн», «Оцінка», and the
  button «Зберегти». Only the fields that changed are sent; nothing changed sends nothing;
- «Опис» is a text area of markdown with two modes, «Редагувати» and «Перегляд». The preview renders
  markdown with no raw HTML: `<script>`, tags and attributes are shown as text and never run; links
  open in a new tab with `rel="noopener noreferrer"`;
- the subtasks of a task that is not a subtask: a title with the progress «2 з 5», the list (key,
  title, status, a link each) and the form «Додати підзадачу» (a title and a button; the subtask
  gets the default status of the project). A subtask has no subtasks and no such form;
- «Видалити задачу».

The estimate is typed as in the create dialog (`1h 30m`, `1г 30хв`) and shows the same errors; the
status and assignee lists are those of the create dialog (the assignees are the members who are not
guests); a task already assigned to a guest also lists that guest, so the select shows its current
value.

## Roles and the archive

- A guest sees everything. Every field is disabled except «Статус», and only on a task assigned to
  them; the other tasks have no enabled field. A guest has no subtask form and no delete.
- An owner, an admin and a member edit every field. «Видалити задачу» is offered to an owner and an
  admin, and to a member for the tasks they created (the API refuses the rest).
- An archived project is read-only for everyone: all fields are disabled, no «Зберегти», no subtask
  form, no delete.

## Deleting

«Видалити задачу» opens a confirmation. A task with subtasks says that its subtasks are deleted with
it. Confirmed, the task is gone from the list and the dialog closes (the address is the project
page). A failed delete keeps the dialog and shows the general error.

## Loading and errors

The dialog opens at once; until the tasks and the statuses load, its body is a placeholder of the
fields. A failed load is the `LoadError` with a retry. A failed save shows the general form error
and keeps the typed values; `PROJECT_ARCHIVED` has its own text.

## Narrow screens and schemes

At 390 px the dialog and the fields fit with no horizontal scroll. Light and dark schemes use the
tokens only.
