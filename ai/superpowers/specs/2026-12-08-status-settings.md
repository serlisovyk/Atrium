# Status settings

Spec for MY-500: the statuses of a project on its settings page and the copy of statuses in the
create project dialog. The routes are in `2026-12-07-project-statuses.md`; the page they extend is
in `2026-12-08-project-settings.md`. The web app only hides what a role cannot do; the API still
answers `403`.

## The section «Статуси»

Owner and admin only, like the page. An `h2` «Статуси» on the settings page, between «Загальне» and
«Гості»: the statuses in the board order, a button «Додати статус» above them.

- A row: a colour dot, the name, the category label («Беклог», «Не розпочато», «У роботі»,
  «Виконано», «Скасовано»; «Backlog», «Not started», «In progress», «Done», «Canceled» in English)
  and four icon buttons «Підняти», «Опустити», «Змінити» and «Видалити», each with the status name
  in its label («Підняти статус QA»).
- The first row has «Підняти» disabled, the last one «Опустити» disabled. A move sends the new
  position at once and the list shows the new order after it; the buttons work from the keyboard,
  there is no drag-and-drop (the board brings it). A second move is ignored until the first one is
  saved, so the focus stays on the button; a failed move is the general alert.
- Loading shows placeholder rows of the status shape; a failed load is the `LoadError` with a retry.
- The colour dot reads on every surface in both schemes (3:1); the name and the category label carry
  the meaning, the dot is decoration.
- An archived project lists the statuses without buttons and with the note «Проєкт в архіві:
  відновіть його, щоб змінити статуси».

## Add and edit

- «Додати статус» opens a dialog «Новий статус»; «Змінити» a dialog «Змінити статус» with the
  current values. Fields: «Назва», «Колір» (gray, blue, green, yellow, orange, red, purple, pink),
  «Категорія»; the buttons are «Додати» and «Зберегти». The new status is last and gray by default,
  in the category «У роботі».
- The name is trimmed, 1 to 50 characters; an invalid value is shown at its field and nothing is
  sent. The dialog closes after a success and the list shows the change.
- `STATUS_REQUIRED` (`409`, the new category would leave the project without an open or without a
  `done` status) is the form alert «У проєкті має лишитися хоча б один відкритий статус і хоча б
  один зі статусом «Виконано»»; `PROJECT_ARCHIVED` and any other failure are the form alerts of the
  other forms.

## Delete

«Видалити» opens a dialog «Видалити статус?».

- The status has no tasks: «Статус "{{name}}" буде видалено.» and the button «Видалити».
- The status has tasks: «Задач у статусі: {{count}}. Оберіть, куди їх перенести.», the field
  «Перенести задачі до» with the other statuses (the first is chosen) and the button «Видалити». The
  tasks of the project are counted from the loaded task list; while it loads the dialog shows a
  spinner, a failed load the `LoadError`.
- `STATUS_REQUIRED` is the same alert as above, the dialog stays open; closing it changes nothing.

## Create project: copy statuses

The create dialog gets a select «Скопіювати статуси з проєкту». Its first option «Стандартний набір»
is chosen and sends nothing; the other options are every project of the workspace, an archived one
too, shown as «Назва (КЛЮЧ)» and «Назва (КЛЮЧ) · в архіві». A chosen project is sent as
`copyStatusesFrom`. A workspace without projects has no select. A `400` with
`{ copyStatusesFrom: INVALID }` (the project is gone) is shown at the field.
