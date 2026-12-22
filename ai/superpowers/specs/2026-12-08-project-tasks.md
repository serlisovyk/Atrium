# Creating tasks and the temporary task list

Spec for MY-501: a member creates tasks in the project page and sees them in a list. The routes are
in `2026-12-08-tasks.md` and `2026-12-07-project-statuses.md`; the page is in
`2026-12-08-projects-web.md` and `2026-12-08-project-settings.md`. The list is temporary: the board
of phase 11 replaces it. The web app only hides what a role cannot do; the API still answers `403`.

## The list

- Under the header of the project page, the tasks of the project grouped by status, in the order of
  the statuses of the project. A group is an `h2` with the status name and the number of its tasks.
  A status with no task has no group. Inside a group the newest task is at the bottom (the order of
  the API).
- A row: the key (`WEB-12`), the title, the priority (none shows nothing), the deadline as a short
  date, the estimate as `1г 30хв` (`1h 30m` in English), and the avatar of the assignee with the
  name as its label. A long title wraps; at 390 px the meta drops under the title.
- Loading shows placeholder rows of the row shape; a failed load of the tasks or the statuses is the
  `LoadError` with a retry. No task at all: the empty state «Задачі з'являться тут».
- Everybody who sees the project sees the list: a guest, and an archived project too.

## Creating

- A button «Нова задача» in the header of the project page, after the gear. A guest and an archived
  project have no button.
- The key **C** opens the same dialog. It works on the project page only: not in an archived
  project, not for a guest, not while a dialog is open or the focus is in a field, not with a
  modifier held, not below the desktop width (as every key).
- The dialog «Нова задача» has the fields: «Назва» (required, 1 to 200 characters, trimmed),
  «Статус» (the statuses of the project, the first status of the category «not started», To do in a
  default project, is chosen), «Виконавець» (the members who are not guests, «Не призначено» is
  chosen), «Пріоритет» (none is chosen), «Дедлайн» (a date, optional), «Оцінка» (optional). The
  focus starts in the title. A failure to load the statuses or the members is the `LoadError` in the
  dialog.
- An invalid value is shown at its field and nothing is sent. A failure of the server is the form
  alert (the general one, or «Проєкт в архіві: відновіть його, щоб змінити» for `PROJECT_ARCHIVED`).
- On success the dialog closes and the new task is in its group at the bottom of the list. The key
  of the first task of a project `WEB` is `WEB-1`.

## The estimate

- Typed as hours and minutes: `1h 30m`, `1г 30хв`, `2h`, `45m`; both languages are accepted in
  either interface language, the letters are case-insensitive, the space is optional (`1h30m`). The
  hint under the field gives an example.
- It is stored in minutes. Not a multiple of 15 minutes (`1h 10m`) is the error «Крок — 15 хвилин»
  («Step is 15 minutes» in English): no rounding. More than 40 hours is «Занадто довге значення»;
  text that is not an estimate, and zero, is «Некоректне значення». Empty means no estimate.
- The list shows it in the language of the interface.

## The key C in the list of keys

«Нова задача» with the key `C` is in the list of the `?` dialog and of `/account/shortcuts`, in its
own group «Задачі». It is muted with the note «На сторінці проєкту» outside an active project page
(an archived project too, the account pages, the other pages of a workspace) and hidden from a
guest, as the manager keys are hidden from a member.

## Keyboard and narrow screens

The button, the fields and the dialog are real controls; Escape closes the dialog and the focus
returns to the button. At 390 px the dialog and the rows fit with no horizontal scroll.
