# Task dialog in two columns

Spec for MY-662: the layout of `TaskDialog` and how its fields are saved.

## Today

One narrow column: a form (title, description, status, assignee, priority, deadline, estimate,
points, sprint) with a «Зберегти» button in the middle, then labels, subtasks, delete, time,
activity. Nothing says where the task ends and its properties or discussion begin.

## Layout

- The dialog is wide (`size="wide"`); its address and the way it closes are unchanged.
- **Header:** the task key (`WEB-12`), for a subtask a link to its parent, the close button.
- **Wide screen (48rem and up), two columns.**
  - The left column is flexible: the title (edited in place), «Опис», «Підзадачі» (a top-level task
    only), «Активність» (the feed, the comment field at its end).
  - The right column is a panel of about 18rem on the surface background, no border line. Its
    sections: «Властивості» (status, assignee, priority, deadline, estimate, points for a top-level
    task, sprint with sprints on), labels, «Час», and at the bottom «Видалити задачу» (only where
    `getTaskAccess` allows it).
  - Sections are told apart by headings and spacing.
- **Phone (390 px), one column:** title, properties panel, description, subtasks, activity. The
  panel is the same, only stacked.
- Opening the dialog focuses the dialog body, not the title.

## Saving

There is no «Зберегти» button. Every field saves alone and at once.

- **A select (status, assignee, priority, points, sprint):** the choice sends one `PATCH` with that
  one field.
- **Deadline and estimate (text inputs):** saved when the focus leaves the input or on `Enter`; one
  `PATCH`, one field. An invalid estimate (not a multiple of 15 minutes, too long) shows its message
  under the input, sends nothing and keeps the typed text.
- **Title:** saved when the focus leaves or on `Enter`; an empty title shows «Обов'язкове поле»,
  sends nothing and keeps the text. Surrounding spaces are trimmed.
- **Description:** shown rendered. The «Редагувати / Перегляд» switch beside the heading opens the
  editor (`Редагувати`) and closes it (`Перегляд`). It saves when the focus leaves the whole editor,
  on `Ctrl+Enter` or when the switch goes back to «Перегляд», and returns to the rendered view.
- **Labels:** as before, one `PATCH` per change.
- `Escape` in a text field with an unsaved edit drops the edit and keeps the dialog open; in the
  description editor it always drops the edit and leaves the editor; in a text field with nothing to
  drop it closes the dialog as usual.
- A field that changed nothing sends no request.
- **Optimistic.** The list cache takes the new value at once, so the field, the rows behind and the
  status group change before the answer. On an error the cache goes back, the field shows the old
  value and a toast says «Не вдалося зберегти зміни». The feed and the rest refresh from the server
  afterwards.
- **A foreign change while a field is focused** (`task:*` event, refetch) does not touch that field.
  The server value shows once the focus has left.
- **Closing the dialog with an unsaved edit** (title, description, deadline, estimate) saves it
  silently, without a question.

## Access (unchanged, `getTaskAccess`)

- Member, admin, owner: every field. Delete: owner, admin or the creator.
- Guest: only the status of a task assigned to them; the title and the description are read-only,
  the other selects and inputs disabled; no description switch, no delete.
- Archived project: everything is read-only, no description switch, no delete, no comment field.

## Not in this change

The deadline and the estimate keep their native input and text field (the date and combobox fields
are MY-663); the create-task dialog (MY-664); the API.
