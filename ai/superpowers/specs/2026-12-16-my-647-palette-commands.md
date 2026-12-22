# Commands in the palette (Ctrl+K)

Spec for MY-647: the search palette of `2026-12-16-my-609-search-palette.md` also runs the frequent
actions, so a person creates a task, moves around and changes the theme without the mouse.

## What a command is

- A row of the same `listbox` (an option) with an icon, a name and, when the action has a key in the
  list of keys, that key (`C`, `G` `M`, `G` `S`) as `kbd`; the key is part of the name of the
  option, so a screen reader reads it.
- A command and its key run one action: the command calls what the key, the button or the menu calls
  (the create-task dialog, the navigation to a section, the theme and the language setters, the
  sign-out).
- A command the role may not run is not shown. The set of the first version, in this order:
  - «Створити задачу» (en: «Create task»): not for a guest. In an active project it opens the create
    dialog of that project. Elsewhere (and in an archived project) a second step lists the active
    projects and the pick opens the project and its create dialog.
  - «Перейти до проєкту…»: the second step lists the projects of the workspace (an archived one is
    marked «Архів», and goes last), the pick opens the project.
  - «Перейти до простору…»: the second step lists the workspaces of the person, the pick opens the
    overview of it.
  - «Мої задачі»; «Налаштування простору» (owner and admin only); «Акаунт».
  - «Змінити тему»: the next theme in the order system, light, dark. «Змінити мову»: the other
    language.
  - «Вийти»: signs out and opens the login page.
- A command is found by its name and by its keywords, in the interface language (the keywords of the
  Ukrainian text carry the English words too): «створ» finds «Створити задачу», «тема» finds the
  theme, «theme» too. A word matches by its beginning.

## What the list shows

- Empty field: the recent tasks (as before) and, in a group «Команди» (en: «Commands»), up to 5
  commands, the ones the person ran most often (ties keep the order above; with no history the first
  five of it).
- Text without `>`: from 2 characters the commands that match come as the group «Команди» **before**
  the groups of the search, at once, without waiting for the answer. One character shows only the
  hint «Введіть щонайменше 2 символи». An answer with no rows while a command matches shows the
  commands only; with none of both the old message.
- `>` as the first character: only commands, no request to the API. The text after `>` is trimmed
  and filters them; `>` alone lists all the commands the role has. Nothing matching: «Нічого не
  знайдено за «text»».
- The first row is active as ever, so «створ» and `Enter` creates a task, `>` and `Enter` runs the
  first command.

## The second step

- `Enter` or a click on a command with a second step does not close the palette: the field empties,
  its label is the name of the command and its placeholder says what to pick («Оберіть проєкт»,
  «Оберіть простір»); the list is the targets, the typed text filters them by name and key. The pick
  runs the command on it and closes the palette.
- `Backspace` in an empty field goes back to the first step; `Esc` and the close button close the
  palette as before.
- The targets load like any list: a skeleton while loading, a message for none, a retry on a failed
  load is not offered (the lists are the ones of the sidebar and the switcher, already in the
  cache).

## After a command

- The palette closes and the focus goes where it was, except the commands that open a dialog (the
  create dialog takes it).
- The run is counted per person in the browser, for the «frequent» list: `atrium.commands.<userId>`
  holds the count per command; it is removed on sign-out and named on the privacy page.

## Not in this task

Commands for the planner, documents or the admin screens; a command with a text argument (a task
title in the palette); a setting to hide or reorder commands; a hint about `>` outside the
placeholder.
