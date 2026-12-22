# Projects in the web app

Spec for MY-494: the projects of a workspace on screen. The data and the rules are in the API specs
(`2026-12-07-api-projects.md`, `2026-12-07-project-archive.md`, `2026-12-07-project-guests.md`); the
intent is in `2026-12-07-tasks-design.md` ("Projects"). Rename, archive, delete and guests have no
screens yet; the board and the list of tasks come later and land on the project page.

## Routes

| Path                                | Screen               | Who                         |
| ----------------------------------- | -------------------- | --------------------------- |
| `/workspaces/<slug>/projects`       | the list of projects | every role of the workspace |
| `/workspaces/<slug>/projects/<KEY>` | the project page     | every role that sees it     |

An unknown key, a key of another workspace, a key a guest was not added to and a malformed key
(`web`) are the same «не знайдено» page, inside the shell.

## Sidebar

- The «Tasks · soon» item is gone. In its place: «Проєкти» / «Projects», a link to the list with the
  folder icon and the keys `G` `P`. It is the current item only on the list itself, not on a
  project.
- Expanded: under it, one link per **active** project, oldest first, each as the key and the name (a
  long name is cut with an ellipsis; the full name is the `title`). The current project is marked
  like the current item. There is no cap: the section scrolls with the sidebar.
- Collapsed: only the «Проєкти» icon, with the tooltip of any other item (name and keys). The
  projects are not shown.
- A guest sees only the projects they were added to; no project is no row under the link.
- While the list loads nothing is added under the link; a failed load shows the section error with
  «Спробувати ще раз» under the link; an empty list adds nothing.

## Shortcut

`G P` opens the list of projects, in the navigation group, for every role of a workspace. The
«Гарячі клавіші» list shows it between `G O` and `G M` (outside a workspace it is muted with the
note, as the other workspace keys). Everything else of `2026-12-06-keyboard-shortcuts.md` and
`2026-12-07-hotkeys.md` holds.

## The list

One `h1` «Проєкти» and:

- A button «Створити проєкт» for the owner and the admin, at the right of the heading, shown when
  the workspace has projects. A member and a guest have none.
- Active projects, oldest first, each a link to its page: the key, the name and the description cut
  to one line when there is one.
- «Архів»: a second heading (`h2`) with the archived projects in the same form, shown only when
  there is one. Archived projects are not in the sidebar.
- Loading: a spinner. Failed: the section error with a retry.
- Empty (no project at all): «Проєктів поки немає»; the owner and the admin see a description and
  the button «Створити проєкт», a member and a guest see «Проєкти створюють власник і адміністратор»
  and no button.

## Creating a project

The dialog «Створити проєкт» has the fields «Назва», «Ключ» and «Опис» and the button «Створити».

- **Key suggestion.** While the key has not been typed by hand it follows the name:
  `toProjectKey(name)` (`Сайт` gives `SAI`, `Mobile app` gives `MA`); a name that gives no key
  leaves it empty. Once the user types in the key, it stops following. Clearing the key makes it
  follow again.
- The key is made upper case as it is typed; only `A`–`Z` pass the schema, five at most. The hint
  under the field: «Латинські літери, щонайменше 2. Пізніше змінити не можна.» / the English
  equivalent.
- The name is trimmed, 1 to 100 characters; the description is optional, up to 2000. Errors are
  field codes shown at the field (`REQUIRED`, `TOO_LONG`, `INVALID`).
- A key that exists in the workspace: `409`, the field error `KEY_TAKEN` («Цей ключ уже зайнятий»)
  at the key field; the dialog stays open and the name is kept.
- Any other failure is the form-level alert; a second submit while one runs sends nothing.
- Success: the dialog closes, the project is in the sidebar and its page opens.
- The description is a single-line field: it is a short line, and the form has no multi-line field
  yet.

## The project page

- The `h1` is the name; next to it the key as a badge and, for an archived project, a badge «Архів».
  The description follows when there is one. A link «Усі проєкти» above leads to the list.
- Under it the empty state «Задачі з'являться тут» (the board and the list come in a later phase).
- A project is loaded before the page shows; a failed load of anything but «not found» is the error
  boundary of the shell, as for a workspace.

## The audit log

`project_created` reads «Створено проєкт Сайт» / «Created the project Сайт» in the workspace log,
with the folder icon (the texts and icons of all project events already exist).

## Keyboard and narrow screens

Everything is a link or a button; the dialog is the shared one (Escape closes it, the focus returns
to the button). At 390 px the list is one column, the heading and the button wrap, the sidebar is
the drawer with the same section.
