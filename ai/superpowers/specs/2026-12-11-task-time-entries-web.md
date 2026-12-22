# Time in the task dialog

Spec for MY-532: the task dialog shows the time spent on a task and lets a person log it. The
endpoints and events are `2026-12-11-time-entries.md`. The timer button is a separate task.

## The section

- A section «Час» sits in the task dialog between the fields (with labels and subtasks) and the
  activity feed. A heading names it.
- **Summary.** «Витрачено» is `spentMinutes`, «Оцінка» is `estimateMinutes` (`—` when there is
  none), both as `1г 30хв` (`1h 30m` in English). A top-level task that has subtasks shows a second
  line, «З підзадачами», with `spentWithSubtasksMinutes`; a subtask shows one line only.
- **Progress bar** only when there is an estimate: it fills `spent / estimate`, never past the full
  width, and has `role="progressbar"` with a name and the value in minutes. The bar compares the
  task's own spent time with its own estimate; the subtasks' time is the second line only.
- **Overrun.** When `spent > estimate` the bar turns to the danger colour and the summary adds
  «Перевитрата: +30хв». The colour is never the only signal: the text says it.
- Pending shows a skeleton, a failed load the `LoadError` with a retry, no entries a short empty
  text. The summary comes from the task, so it shows without waiting for the list.

## The list

- Entries come from `GET .../time-entries` (newest day first), one row each: the author's name (an
  account that is gone is «Видалений користувач»), the day in the interface language
  (`Intl.DateTimeFormat`, `dateStyle: 'medium'`, read as UTC so the day never shifts), the duration,
  the note when there is one.
- The author of an entry sees a pencil and a bin on it; nobody else does, an owner and an admin
  included (the API answers `403`).
- **Edit** turns the row into the same form with the entry's values (duration as `1г 30хв`),
  «Зберегти» and «Скасувати». A successful save or cancel turns it back.
- **Delete** opens a confirm dialog («Видалити запис часу?»); a failure shows an error under the
  row.

## The form

- Shown under the list for an owner, an admin and a member, and for a guest only on a task assigned
  to them. Not in an archived project (the section stays readable).
- Fields: **Тривалість** (free text), **Дата** (a date input, today by default, in the browser's
  calendar day), **Нотатка** (optional, up to 500 characters). A button «Додати».
- Duration is parsed on the client into whole minutes, 1 to 1440. Accepted, case-insensitively and
  with any spaces between the parts: hours and minutes in that order, each at most once (`1h 30m`,
  `1h30m`, `90m`, `2h`, `1г 30хв`, `1 год 30 хв`, `1 година`, `45 хвилин`); hours may be a decimal,
  with a dot or a comma (`1.5h`, `1,5 год`), rounded to the nearest minute; minutes are whole. A
  bare number is refused (`90`), as is a unit without a number, a repeated unit, a wrong order
  (`30m 1h`) and anything else: `INVALID`. Empty is `REQUIRED`, zero is `INVALID`, more than 24
  hours is `TOO_LONG`. Nothing is sent when the text does not parse.
- After a successful add the form is emptied (the date goes back to today) and the entry shows in
  the list and in the summary. A failed request shows the form error and keeps the text.
- Enter in a field submits, like every form.

## Live

- `time-entry:created|updated|deleted` of this task refresh the list and the summary. An own echo is
  skipped. The events of another task are ignored. After a reconnect the open queries are refetched
  (existing).
- Own changes refresh both the list and the summary after the request.

## Keyboard and layout

- Every control is a real element with a name; the pencil and the bin have `aria-label`s; the bar
  has a name.
- At 390 px a row wraps (author and date, then the duration, then the note) with no horizontal
  scroll, and the form fields stack.

## Not in this change

The timer button (MY-533), the report by person or by sprint, spent time on a card or in the list, a
limit per day, entries of other people edited by an admin.
