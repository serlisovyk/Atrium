# Notifications: the bell and the popover

Spec for MY-592: a person sees their notifications in the header: a counter on a bell and a popover
with the list, where a row opens its object and reading is marked.

## The bell

- A ghost icon button in the header, before the help link, in every layout that has the `Header`
  (the shell and the account).
- The counter is `GET /notifications/unread-count`. A badge over the icon shows it: nothing at `0`
  (or while it loads or failed), the number up to `99`, `99+` above. The badge is decoration
  (`aria-hidden`); the name of the button carries the number: «Сповіщення» at `0`, «Сповіщення, 1
  непрочитане», «2 непрочитані», «5 непрочитаних» (`one`, `few`, `many` of `uk`, `en` has `one` and
  `other`), the real number even above 99.
- The button has `aria-expanded` and `aria-controls` of the popover; `Enter`, `Space` and a click
  toggle it.

## The popover

- A native `popover="auto"` placed under the bell by Floating UI (`usePopoverPanel`): `Esc` and a
  click outside close it, `Esc` returns the focus to the bell. It opens on the panel itself
  (`tabIndex -1`), as the filters popover does.
- Width: up to 26rem; on a phone (390 px) the whole width of the screen, directly under the header,
  so it never covers it. The list scrolls inside it (`max-height` of the screen under the header);
  the header of the panel stays.
- The panel has a title «Сповіщення» and, while the counter is not `0`, a button «Позначити все
  прочитаним»: it calls `POST /notifications/read-all`; the counter and the rows refresh and nothing
  stays highlighted.
- The list is `GET /notifications` (20 a page, the newest first) and loads when the popover first
  opens. States: loading is a `SkeletonList` of row-shaped placeholders; a failed load is
  `LoadError` with a retry; no rows is «Сповіщень немає»; otherwise the rows. When the page has a
  `nextCursor`, a button «Показати ще» under the rows loads the next page (no infinite scroll);
  while it loads it is disabled.
- A failed «Позначити все прочитаним» shows «Не вдалося позначити сповіщення» in the panel
  (`role="alert"`); a failed read of one notification shows nothing, the navigation goes on.
- Nothing else of the API is used: no `unread` filter, no deleting.

## A row

- An icon in a circle by the type, the name of the actor (when the actor still exists), the text,
  the project (or the workspace when the notification has no project) and the time
  (`dateStyle medium`, `timeStyle short`, in the interface language). An unread row has a marker dot
  and a medium-weight text; a read one is plain.
- The text by type, with the key and the title of the task (a dash when the task is gone), or the
  project or workspace name (the actor is the line above, so the text is neutral in gender):
  - `task_assigned`: «Вас призначено на WEB-12 Назва»;
  - `task_status_changed`: «Змінено статус задачі WEB-12 Назва»;
  - `task_commented`: «Новий коментар у WEB-12 Назва»;
  - `project_guest_added`: «Вас додано гостем до проєкту Назва»;
  - `invite_accepted`: «Прийнято запрошення до простору Назва» (the actor is the person who joined).
- A collapsed row has `data.count` events (the API merges the unread ones of one type on one task).
  From `2` the text says so: «3 нових коментарі у WEB-12 Назва», «3 зміни статусу задачі WEB-12
  Назва», «Вас призначено на WEB-12 Назва (3 рази)». The web never groups rows by itself; a missing
  or broken `count` is `1`. The types of a notification that has no task never carry one.
- An unknown type (a newer server) shows a neutral icon and the generic text «Нове сповіщення»; it
  is never an error.
- The whole row is the target. It goes to the task (the task dialog opens over the board) when the
  notification has a task, else to the project, else to the workspace overview; with none of the
  three (all deleted) it is a button that only marks it read. A click (or `Enter` on the focused
  link) closes the popover, marks the notification read when it was unread and goes; a middle click
  or `Ctrl`-click opens the target in a new tab and marks it too. The counter drops by one after the
  request.
- Rows are in one `<ul>`; every row is one control (a link or a button) with its whole text as the
  name, `unread` stated for a screen reader through a visually hidden «Непрочитане».

## Real time

- The socket event `notification:created` (`{ id, type }`) invalidates the counter and the list, so
  an open popover and the badge update without a reload. No toast (author's answer). Opening the
  popover does not mark anything read.
- Marking read (one or all) refreshes the counter and the list from the server; there is no local
  patch.

## Not in this task

A page of all notifications; a filter by unread; deleting; a toast; sound; grouping on the web;
notification settings; the unread counter in the tab title.
