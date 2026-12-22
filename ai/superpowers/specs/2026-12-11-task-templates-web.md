# Task templates in the web app

Spec for MY-537: the «Шаблони» section of the project settings and making a task from a template.
The API of `2026-12-11-task-templates.md` does not change; the web app only hides what a role cannot
do, the API still answers `403` and `409`.

## The section «Шаблони» (project settings)

A section of the settings page for an owner and an admin, after «Мітки» (a member sees only the
labels, as now; a guest has no settings).

- The list shows the templates in the order of the API (by name): the name, the title prefix when
  there is one, and the labels as chips. Loading is a skeleton list, a failed load is the
  `LoadError` with a retry, none is the line «Шаблонів ще немає».
- «Додати шаблон» opens a dialog with the form of a template; every row has «Змінити» (the same
  form, filled) and «Видалити» (a confirmation naming the template: «Шаблон «{{name}}» буде
  видалено. Створені з нього задачі не зміняться.»). An archived project shows the list read-only
  with a line saying so, and offers no add, change or delete.
- The form has the fields of a task: «Назва» (the name of the template, 1 to 60 characters, unique
  in the project), «Початок назви задачі» (the title prefix, up to 50), «Опис» (markdown, with the
  Edit / Preview switch), «Мітки» (a multi-select over the labels of the project, no creating),
  «Пріоритет», «Оцінка» (`1h 30m` or `1г 30хв`, a 15-minute step, as in the task form) and «Поінти»
  (only when the project has sprints on).
- A name that is empty or taken is an error at the field («Обов'язкове поле», «Ця назва вже
  зайнята»); a label that was deleted meanwhile is `INVALID` at the labels field. A failure of the
  server is the general error of the form; the dialog stays open and keeps what was typed. A saved
  template shows in the list at once.
- A label deleted in the project disappears from the templates too (the API does it): the chips and
  the form show only the labels that exist.

## Making a task from a template

The dialog «Нова задача» (the button, `C`, the plus of a column) gets a field «Шаблон» above the
form, only when the project has at least one template.

- Its options are «Без шаблону» (the default) and the templates by name. With «Без шаблону» the form
  is the one there is today.
- Choosing a template fills the form: «Опис», «Мітки», «Пріоритет», «Оцінка» and «Поінти» come from
  the template, and the form gets the fields «Опис» (markdown), «Мітки» (the multi-select, no
  creating) and, with sprints on, «Поінти». Every field can be changed before saving; what is
  changed after the choice is kept. Choosing another template (or «Без шаблону») refills the whole
  form: the title and the other fields typed so far are lost, the status stays the one the dialog
  was opened for.
- The field «Шаблон» is the first field of the dialog. It takes the focus only when the dialog opens
  from «З шаблону…»; otherwise the title does, so typing it never picks a template.
- When the template has a title prefix, a line above the title field says «Назва почнеться з
  «{{prefix}}»»: the prefix is not typed in the title, the API puts it before the title; the title
  field is described by that line for a screen reader.
- «Створити» sends one request, `POST .../task-templates/:id/tasks`, with the title, description,
  labels, priority, estimate, points, assignee, due date and status of the form; the answer is the
  new task, which shows in its column. A `400` for a label (`INVALID`) or a title that became too
  long with the prefix (`TOO_LONG`) is shown at that field; a label that was deleted since the form
  opened is left out of the request, and an `INVALID` refreshes the labels. Other failures are the
  general error of the form and keep the dialog open.
- The template of «З шаблону…» is settled once, when the dialog opens: a refetch that changes the
  order of the list does not change it, and an edit of its prefix by another user shows at once.
- A template that was deleted meanwhile answers `404`: the general error stays, the list of
  templates refreshes, the field falls back to «Без шаблону» and the plain form keeps what was typed
  in the fields it shares.
- The templates do not refresh live: the API sends no `task-template:*` events, so another user's
  change shows on the next read (a deleted label refreshes them). A follow-up issue covers the
  events.
- Without templates, with a failed load of the templates, or for «Без шаблону» nothing changes: the
  form and its request are the existing ones.

## The plus of a column

- A project without templates (or while they load or failed to load): the plus opens the dialog, as
  today.
- A project with templates: the plus is a menu with «Нова задача» (the dialog, as the plus did) and
  «З шаблону…» (the dialog with the first template chosen; the field «Шаблон» has the focus, so
  another one is picked in it). Both open the dialog on the status of that column. The menu works
  from the keyboard (`Enter`, arrows, `Escape`).
