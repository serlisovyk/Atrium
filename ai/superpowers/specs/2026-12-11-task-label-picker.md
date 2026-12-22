# Choosing the labels of a task

Spec for MY-611: the field «Мітки» of the task dialog and the multi-select with search in
`packages/ui` that it stands on. The API does not change: a task already takes `labelIds`
(`PATCH .../tasks/:number`, the complete set, at most `TASK_LABELS_MAX`) and a label is made with
`POST .../labels`. The web app only hides what a role cannot do; the API still answers `403` and
`409`.

## The multi-select (`packages/ui`)

A labelled field: a control that holds the chosen items as chips and a text input, and a list of
options under it. It knows no i18n, router or query: every text and every option comes in as a prop.

- An option has a value, a text (what the search matches and what assistive technology reads) and
  optional content (what the chip and the row show, e.g. a `LabelChip`).
- The list opens when the input is focused by a click, or on typing or `ArrowDown`, and closes on
  `Escape`, on a click outside and when the focus leaves the field. It is a popover placed under the
  control, as wide as the control, and it flips above when there is no room.
- Typing filters the options by their text, ignoring case. With no match the list says so.
- A row shows the content and a check mark when the option is chosen. Clicking a row, or `Enter` on
  the active one, chooses or clears it; the list stays open and the typed text is cleared.
- When the text is not empty and no option has exactly that text (ignoring case), the last row is
  the action «create» with the text. Choosing it calls `onCreate(text)` and clears the text after it
  resolves; it is not offered again until then.
- Keyboard: `ArrowDown` and `ArrowUp` move the active row (wrapping), `Enter` acts on it, `Escape`
  closes the list (and does not close a dialog around the field; with the list closed it is left to
  the browser), `Backspace` in an empty input clears the last chosen item. The focus stays in the
  input; the active row is shown through `aria-activedescendant`.
- Each chip has a button «remove» that clears its item.
- At `max` chosen items the unchosen rows are disabled and the create action is not offered; a line
  says why.
- Disabled: the chips stay, with no remove buttons, and the input is disabled and keeps its label;
  the list does not open.
- ARIA: the input is a `combobox` (`aria-expanded`, `aria-controls`, `aria-autocomplete="list"`,
  `aria-activedescendant`) with the visible label; the list is a `listbox` with
  `aria-multiselectable`, a row is an `option` with `aria-selected` (and `aria-disabled` at the
  limit). A hint and an error are linked through `aria-describedby`; the error is announced.
- 390 px: the chips wrap, the input takes the rest of the line (at least a few characters); both
  themes use the tokens only; the list is scrollable when long.

## The field «Мітки» in the task dialog

A section «Мітки» between the task form and the subtasks, with the multi-select labelled «Мітки».

- The chosen items are the labels of the task, as `LabelChip`s (a dot of the label's colour and the
  name); the options are the labels of the project in the order the API gives (by name). An id of
  the task that has no label in the list (one deleted a moment ago) is not shown.
- Choosing or clearing a label saves at once: one `PATCH` with the complete new `labelIds` (no
  «Зберегти»; the form's save button is for the other fields). While it runs the field ignores new
  changes; afterwards the dialog, the board card behind it and the history row «додано мітки: …» /
  «прибрано мітки: …» show the change.
- Typing a text with no exact match offers «Створити мітку «{{name}}»». Choosing it creates the
  label in the project and then puts it on the task (the same `PATCH`). Its colour is the next one
  of the palette (the eight colours of the statuses, in their order) by the number of labels the
  project has now: the project's `n`-th new label gets colour `n mod 8`, so new labels differ; it is
  not the API default.
- At `TASK_LABELS_MAX` labels the field offers no more and says «Найбільше {{max}} міток».
- Not editable for a guest and in an archived project: the labels are shown, the input is disabled,
  the list does not open; with none, the placeholder says «Міток немає». A guest and an archive hide
  nothing else of the dialog.
- Loading the labels shows a placeholder where the field will be; a failed load is the `LoadError`
  of the section with a retry.
- Errors, in words at the field (`role="alert"`), the choice is not lost:
  - `PATCH` answers `400` with `{ labelIds: INVALID }` (a label was deleted while the dialog was
    open): «Мітку вже видалено. Оберіть мітки ще раз», and the labels are reloaded;
  - creating answers `409` with `{ name: NAME_TAKEN }`: «Ця назва вже зайнята»;
  - any other failure: «Не вдалося зберегти мітки. Спробуйте ще раз». The message goes away on the
    next successful change.
- A label created, renamed or deleted in another tab changes the options and the chips without a
  reload (the existing label events).
