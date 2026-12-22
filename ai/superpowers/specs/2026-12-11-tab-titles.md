# Tab titles

Spec for MY-580: every page sets the title of the browser tab, so open tabs, the history, bookmarks
and (later) a screen reader tell where the user is. Today every page shows the `Atrium` of
`index.html`.

## Format

`most specific · context · Atrium`, parts joined by `·`; the app name is always last. A page with no
context is `most specific · Atrium`. The text is in the language of the interface (`uk` or `en`).

| Page                   | `uk`                                         | `en`                                    |
| ---------------------- | -------------------------------------------- | --------------------------------------- |
| Sign in                | `Вхід · Atrium`                              | `Sign in · Atrium`                      |
| Register               | `Реєстрація · Atrium`                        | `Register · Atrium`                     |
| Reset password (link)  | `Новий пароль · Atrium`                      | `New password · Atrium`                 |
| Invitation (link)      | `Запрошення до простору · Atrium`            | `Workspace invitation · Atrium`         |
| No workspace yet (`/`) | `Створіть простір · Atrium`                  | `Create a workspace · Atrium`           |
| Workspace overview     | `Огляд · <workspace> · Atrium`               | `Overview · <workspace> · Atrium`       |
| Members                | `Учасники · <workspace> · Atrium`            | `Members · <workspace> · Atrium`        |
| Workspace log          | `Журнал · <workspace> · Atrium`              | `Log · <workspace> · Atrium`            |
| Workspace settings     | `Налаштування · <workspace> · Atrium`        | `Settings · <workspace> · Atrium`       |
| Projects               | `Проєкти · <workspace> · Atrium`             | `Projects · <workspace> · Atrium`       |
| Project, board view    | `Дошка · <KEY> · Atrium`                     | `Board · <KEY> · Atrium`                |
| Project, list view     | `Список · <KEY> · Atrium`                    | `List · <KEY> · Atrium`                 |
| Project settings       | `Налаштування · <KEY> · Atrium`              | `Settings · <KEY> · Atrium`             |
| Open task              | `<KEY>-<n> <task title> · Atrium`            | `<KEY>-<n> <task title> · Atrium`       |
| Account                | `Акаунт · Atrium`                            | `Account · Atrium`                      |
| Account security       | `Безпека · Акаунт · Atrium`                  | `Security · Account · Atrium`           |
| Account shortcuts      | `Гарячі клавіші · Акаунт · Atrium`           | `Keyboard shortcuts · Account · Atrium` |
| Admin users            | `Користувачі · Адміністрування · Atrium`     | `Users · Administration · Atrium`       |
| Admin audit            | `Журнал акаунтів · Адміністрування · Atrium` | `Account log · Administration · Atrium` |
| Page not found         | `Сторінку не знайдено · Atrium`              | `Page not found · Atrium`               |
| Error screen           | `Щось пішло не так · Atrium`                 | `Something went wrong · Atrium`         |

`<workspace>` is the name of the workspace, `<KEY>` the key of the project.

## Rules

- **While data loads** the route waits for its loader, so the workspace name is there when the title
  is set: a title without its context part is never shown on a workspace page. A task whose title is
  not known (the list failed to load, or the number is not in it) is `<KEY>-<n> · Atrium`.
- **A failed or missing load.** An unknown workspace or project (404) shows the page-not-found
  title; any other failure of a loader shows the error-screen title.
- **Changing the language** updates the title of the open tab at once; no reload and no navigation.
- **Moving between pages** sets the title of the new page; the browser history keeps each entry's
  title.
- **Renaming** a workspace or a task does not update the tab of a page that is already open; the new
  name appears at the next navigation. A project key cannot change.
- Opening a task keeps the project behind the dialog, but the tab shows the task.
- `og:title` and the other meta tags of `index.html` do not change.

## Not in scope

A live region that announces the page change (the «Доступність» stage builds on these titles); an
unread counter or presence in the title; a title that follows a rename without navigation.
