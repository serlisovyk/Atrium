# Web: a task edit conflict

**Behavior change (the task dialog).** Saving the title or the description of a task that someone
else changed meanwhile no longer overwrites their text and no longer ends in a toast. Decisions of
the author (2026-12-22); the API is MY-698.

## When the version is sent

- `expectedUpdatedAt` goes with a change of the title or the description only (typed text and a
  ticked checkbox of the description). Status, assignee, labels and the rest are sent without it.
- While the text of the field in the task is still the one the person started from, the version is
  the newest `updatedAt` the web has. If the text has changed since, the version is the one the
  person saw, so the API answers `409`.
- Saves of one task go one after another: the next one reads the `updatedAt` of the answer to the
  previous one. Two quick autosaves, of one field or of two, do not conflict with each other.

## On `409 TASK_EDIT_CONFLICT`

- The task of `error.details.task` replaces the task in the cache.
- The field keeps the text of the person, and so does its draft (the title has a draft now, like the
  description). Focus and caret stay where they are.
- At the field a warning (`role="alert"`): «Задачу змінив інший учасник»,
  with two buttons.
- While it is on screen the field saves nothing: not on blur, `Enter`, `Ctrl+Enter`, a ticked
  checkbox or a closing dialog. The other fields save as usual.
- The description is not switched back to the editor by itself: in view mode it shows the text of
  the person rendered, with the warning under it.
- If the text on the server is already the one that was sent, there is no warning.

## The two actions

- «Показати нову версію»: the field takes the text of the server. The draft
  keeps the text of the person, and a note at the field says so with the button «Повернути
  мій текст», which puts it back to be saved as usual. Typing something new removes the
  note.
- «Зберегти мою версію»: the save is repeated with the `updatedAt` of the `409`
  body. Another change of the text made meanwhile gives the warning again.
- After either button the focus returns to the field.

## The rest

- A change that arrives by realtime while a field is focused or open but not changed shows in the
  field, without a warning.
- `Escape` and «Скасувати» of the draft note still drop the edit and its draft, warning
  included.
- A draft remembers the text and the version it was written against. Restored after someone else
  changed the field, its save gives the warning instead of overwriting.
- A save that conflicts after the dialog was closed shows the toast with the conflict message; the
  text waits in the draft.
