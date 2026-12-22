# Project settings and guests

Spec for MY-495: the settings screen of a project. The routes it calls are in
`2026-12-07-project-archive.md` and `2026-12-07-project-guests.md`; the screens it builds on are in
`2026-12-08-projects-web.md`. The web app only hides what a role cannot do; the API still answers
`403`.

## Route and entry

`/workspaces/<slug>/projects/<KEY>/settings`. Owner and admin only: for a member or a guest, opened
by URL, it is the «не знайдено» page of the workspace; an unknown or malformed key is the same page.
The entry is a gear button «Налаштування проєкту» in the header of the project page, shown to the
owner and the admin; there is no sidebar item.

## The page

`h1` «Налаштування проєкту», a link back to the project above it, and three sections, each under an
`h2`: «Загальне», «Гості», «Архів і видалення». The narrow content column, like the settings of a
workspace.

## Загальне

A form with «Назва» and «Опис» holding the current values and the button «Зберегти»; the key is not
editable. The name is trimmed, 1 to 100 characters; the description is optional, up to 2000. An
invalid value is shown at its field and nothing is sent. `PROJECT_ARCHIVED` (`409`, an archived
project) is the form alert «Проєкт в архіві: відновіть його, щоб змінити»; any other failure is the
general alert. After a save the page, the project page, the list and the sidebar show the new name.

## Гості

- The guests of the project: avatar, name, email and a button «Прибрати» (the name is in its label).
  Removing needs no confirmation: it is undone by adding the guest again. Empty: «У проєкті поки
  немає гостей».
- Under them «Додати гостя»: the guests of the workspace who are not in the project yet, each with a
  button «Додати» (the name is in its label). A guest is added at once.
- The workspace has no guest at all: the hint «У просторі немає гостей. Запросіть гостя на сторінці
  учасників» with a link to the members page. Every workspace guest is in the project already: «Усіх
  гостей простору вже додано».
- `NOT_A_GUEST` (`422`, the person is no longer a guest) is the alert «Цей учасник більше не гість»;
  any other failure of adding or removing is the general alert. Loading shows placeholder rows of
  the guest shape, a failed load of the guests or of the members the `LoadError` with a retry.
- Guests are managed in an archived project too.

## Архів і видалення

- An active project: «Архівувати проєкт» with the hint that it becomes read-only. An archived one:
  «Відновити проєкт». Neither asks for a confirmation (both are undone). A failure is the general
  alert.
- Delete (owner only; an admin does not see it): a button «Видалити проєкт» opens a dialog «Видалити
  проєкт?» that says the project and its tasks go for good and asks to type its **key**. The field
  «Ключ проєкту»; a different key is shown at the field and nothing is sent; `400`
  `{ key: INVALID }` of the server is shown there too. On success the person goes to the list of
  projects. Closing the dialog changes nothing and clears what was typed.

## The project page

- An archived project shows a strip «Архів, тільки читання» under the header; the «Архів» badge
  stays.
- An archived project is not in the sidebar and is in the «Архів» of the list (as before).
- A guest sees the projects the API gives them and no gear button or create button.

## The audit log

The texts and icons of `project_renamed`, `project_archived`, `project_restored`, `project_deleted`,
`project_guest_added` and `project_guest_removed` already exist in both languages; a test pins them.

## Error messages

`PROJECT_ARCHIVED` and `NOT_A_GUEST` have a message in both languages (`errors.form`), shown by any
form or action that fails with them instead of the general «Щось пішло не так».

## Keyboard and narrow screens

Everything is a button or a link; the delete dialog is the shared one (Escape closes it, the focus
returns to its button). At 390 px the sections stack and a guest row cuts a long name or email with
an ellipsis, its button stays on the row.
