# Create-task dialog with every property

Spec for MY-664: what the «Нова задача» dialog shows, how it reacts and what the create endpoint
accepts.

## Today

The dialog (`size="wide"`) is a form of the title, status, assignee, priority, deadline and
estimate. The description, the labels, the points and the sprint exist only on the template path or
are added after opening the task.

## Dialog

- Opened by the «Нова задача» button, by `C` on a project page, by a column «+» (that column is the
  status), or from a template entry. A guest and an archived project never get it, as before. A key
  press while a dialog is open does nothing, as before.
- **Template select** on top, only when the project has templates: choosing one fills the fields
  below, and the first template is chosen when the dialog was opened from a template.
- **Title:** a large borderless input with the placeholder «Назва задачі», focused on opening. Its
  label stays for screen readers. A title prefix of the chosen template is shown in a line above the
  form.
- **Description:** the markdown field with the «Редагувати / Перегляд» switch, in the edit mode
  first.
- **Properties:** one row of chips under the description, wrapping onto more lines when it does not
  fit: status, assignee, priority, deadline, estimate, labels, and with sprints on also points and
  sprint.
  - A chip is a button showing the value; with no value it shows the name of the property in muted
    text. Its accessible name is «<property>: <value>».
  - A click opens a popover with the same field as in the forms: a select (status, assignee,
    priority, points, sprint), `DateField` (deadline), `ComboboxField` (estimate),
    `MultiSelectField` (labels). A select closes the popover once a value is chosen; `Escape` or a
    click outside closes it, and the focus returns to the chip.
  - The estimate keeps its rule (15-minute steps) and shows its message in the popover; the chip of
    a field with an error is marked, and the message «<label>: <message>» is shown under the row.
- **Create button** «Створити» at the bottom. `Ctrl+Enter` (also `Cmd+Enter`) in the title or the
  description creates the task like the button does.
- **On success** the dialog closes. **On an error** it stays open with every field kept and the
  message of the field or the form (`PROJECT_ARCHIVED`, a deleted label, a template deleted
  meanwhile): as before.
- **Phone (390 px):** the dialog is full width and the chips wrap onto rows.
- There is no «Створити ще одну».

## One request

Everything filled in goes into one request:

- No template: `POST /workspaces/:slug/projects/:key/tasks` with `title`, `description`, `statusId`,
  `assigneeId`, `priority`, `dueDate`, `estimateMinutes`, `points`, `sprintId` and `labelIds`.
- A template: `POST .../task-templates/:id/tasks` with the same body (the template's own values are
  the starting values of the fields; what the person left is what is sent).
- Empty assignee, deadline, estimate, points and sprint go as `null`; no labels go as `[]`. A label
  the project no longer has is dropped before sending; if the server still refuses a label the
  labels are reloaded and the person chooses again.

## API

`createTaskRequestSchema` gets `labelIds` (an optional list of uuids, at most `TASK_LABELS_MAX`;
absent means none).

- Every label must belong to the project of the task; otherwise `400` with
  `details: { labelIds: 'INVALID' }`, the message and the check of `PATCH`. Nothing is created then
  (the task, its number and its history roll back).
- A label named twice counts once. Labels are saved in the transaction of the task.
- The answer is `201` with the task whose `labelIds` are sorted, the realtime `task:created` carries
  them, and the history of the new task holds only `created` (no `labels_changed`).
- Access is unchanged: owner, admin and member create; a guest gets `403`, an archived project
  `409`.

## Not in this change

«Створити ще одну»; templates of subtasks; the labels of the template endpoint (it keeps its own
merge of the template labels and the request); the task dialog (MY-662) and the project settings.
