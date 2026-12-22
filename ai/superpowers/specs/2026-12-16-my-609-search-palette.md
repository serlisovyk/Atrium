# Search palette (Ctrl+K)

Spec for MY-609: the web palette over the search API of `2026-12-15-my-606-search-api.md`. A person
reaches a task or a project of the open workspace from the keyboard, on any page of it.

## Opening

- `Ctrl+K` (`⌘K` on a Mac) opens the palette on every page of a workspace, in a text field and over
  an open dialog too (the task dialog), where the other keys are ignored; the key is
  `preventDefault`ed so the browser does not take it. With the palette open the key does nothing.
  Like every key of the list it works from the desktop width.
- Outside a workspace (the account pages, the help, the privacy page) the key does nothing: the
  search is per workspace.
- The key is in the list of keys (`?` dialog and `/account/shortcuts`) under «Інтерфейс», «Пошук»
  (en: «Search»), muted with the note «У просторі» outside a workspace, for every role (a guest
  searches too: the API shows them their own projects).
- The header has a button «Пошук» with the key (`Ctrl+K`, `⌘K` on a Mac) from the desktop width
  (48rem) up. Below it the header has no such button: the mobile menu (☰) has a first item «Пошук»
  that closes the menu and opens the palette. Outside a workspace there is neither.

## The palette

- A modal dialog («Пошук») at the top of the screen, centered across. One field (label «Що знайти»,
  placeholder an example) with `role="combobox"`, a list below it (`role="listbox"`, groups
  `role="group"` named by their heading).
- The field is focused on opening. `Esc` or the close button closes the palette and the focus
  returns to where it was.
- The text is trimmed. The request goes out 200 ms after the last keystroke; a request that a newer
  text replaced is cancelled. A text of one character asks nothing.

## What the list shows

- Empty field: the tasks opened last in this workspace, newest first, at most 8, in a group
  «Нещодавні» (en: «Recent»); with none, a line «Почніть вводити назву, ключ задачі або слово з
  опису» (en: «Start typing a title, a task key or a word of the description»).
- One character: a line «Введіть щонайменше 2 символи» (en: «Type at least 2 characters»).
- Two or more characters, loading and no answer yet: a skeleton list (a status «Шукаємо…»). While a
  newer text loads, the rows of the last answer stay.
- An answer: the groups «Задачі» (en: «Tasks») and «Проєкти» (en: «Projects»), only those that have
  rows, tasks first. A group is a heading and its rows; the way groups are built allows another
  group (comments, MY-608) without changing the list, the keys or the rows of the others.
- An answer with no rows: «Нічого не знайдено за «text»» (en: «Nothing found for “text”»).
- A failed request: a `LoadError` with a retry button, in the list.
- A task row: an icon, the key, the title, then «Project name · Status name» (an archived project
  adds «Архів», en: «Archive»); when only the description has the words, the title stays plain and a
  line with the piece of the description follows. The found words are marked with `Highlight`; marks
  come from `fragment`, the title of a task found by a typo has none.
- A project row: an icon, the name (the typed text marked), the key, «Архів» for an archived one.
- A recent row: an icon, the key and the title as saved.

## Keyboard and mouse

- The focus stays in the field. `↓` and `↑` move the active row over all the rows of all the groups
  and wrap at the ends; the active row is `aria-activedescendant` of the field and is scrolled into
  view. The first row is active at the start and whenever the rows change.
- `Enter` opens the active row; a mouse click opens a row, the pointer over a row makes it active.
- A task opens its dialog at `projects/<KEY>/tasks/<n>` (the page behind is the project); a project
  opens its page. The palette closes.

## Recent tasks

- A task is recorded when its dialog shows it (a link, the palette, a typed address): the key, the
  title, the project key, the workspace and the time. Opening it again moves it to the top; a
  changed title replaces the old one.
- They are kept in `localStorage` under `atrium.recent.<userId>`: a list of at most 8 tasks of all
  the workspaces of the person, the palette shows the ones of the open workspace. The privacy page
  names the key. Sign-out removes every such key, like the drafts. A broken value is ignored.

## Not in this task

The group of comments (MY-608); the commands of the palette (MY-647); a page `/search` with filters
(the palette is enough, the author's answer); the search in other workspaces; showing the palette
below the desktop width by a key.
