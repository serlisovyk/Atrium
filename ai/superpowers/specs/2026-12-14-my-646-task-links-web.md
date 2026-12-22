# Links between tasks in the web app

Spec for MY-646: what the task dialog, the board card, the list and the feed show for links between
tasks. The API is `2026-12-13-my-645-task-links.md`; nothing changes there.

## The «Зв'язки» section of the task dialog

- After the subtasks (any task, a subtask too), before the feed. A heading and, per group that has
  items, a labelled list. Groups, in this order: `blocks` «Блокує», `blockedBy` «Заблоковано»,
  `relates` «Пов'язана», `duplicates` «Дублікат», `duplicatedBy` «Дублюється». An empty group is not
  drawn; no links at all shows a short «Зв'язків немає» line.
- An item: the key, the title (a link that opens the task in the dialog, replacing the history
  entry, as a subtask does; a task of another project opens at its own project address) and the name
  of its status category. A closed (`done`, `canceled`) task is marked as such (muted, struck
  through title).
- Loading is a `SkeletonList`, a failed load is `LoadError` with a retry. The links come from
  `GET .../tasks/:number` (`links`) and are refreshed by every `task:*` event of the project.
- Who may change: a member, admin and owner, in an active project; a guest only on a task assigned
  to them; nobody in an archived project. Without that, the section is read-only: no remove buttons,
  no add form.

## Removing

- A remove button per item with the label «Видалити зв'язок з {{key}}», no confirmation (it is
  undone by adding it again). The row disappears at once; on an error it comes back and a line under
  the list says «Не вдалося видалити зв’язок» (`role="alert"`, no toast).

## Adding

- A form under the groups: a «Тип» select with the five groups' names read from the task's side
  («Блокує», «Заблоковано», …) and a «Задача» combobox (`ComboboxField`), the button «Додати
  зв'язок».
- The combobox lists the tasks of the current project (not the task itself): the option is
  `KEY Title`; typing filters by key or title. The tasks come from the task list query the dialog
  already holds, no new request. Any key can be typed in by hand (`API-4`, a task of another project
  of the workspace): the first word of the text is the key, upper-cased. A text whose first word is
  not a task key is the field error `INVALID` («Значення недійсне»).
- `blocks`, `relates` and `duplicates` are sent for this task as the source. `blockedBy` and
  `duplicatedBy` are the same links seen from the other side, so the request goes to the chosen task
  as the source (`POST .../projects/<its project>/tasks/<its number>/links` with this task's key).
  The user needs the right to change that task, and the API answers for it.
- Enter in the combobox with a highlighted option picks it; Enter with the list closed submits. The
  whole flow works from the keyboard. After a success the form is reset (the task field is cleared
  and the type goes back to the first one), the focus stays in the form.
- Errors stay at the field, no toast: `422 SAME_TASK` and `422 LINK_CYCLE`, `409 ALREADY_LINKED` are
  on the task field (`details.taskKey`). Other errors (a missing task `404`, `403`, an archived
  project `409 PROJECT_ARCHIVED`) are the form-level alert.
- The new item appears at once when the chosen task is one of this project's list (key, title and
  status category are known); for another project's key it appears when the answer comes. On an
  error the optimistic item is removed.

## «Заблоковано» on the board card and in the list

- A task with `isBlocked` shows a mark: a lock icon and the text «Заблоковано». It is on the card of
  the board (and of «Мої задачі»), in a row of the list table and in a list card.
- It has a hint (a `Tooltip`, shown on hover only) «Чекає на іншу задачу, яка ще не закрита. Яку
  саме, видно в зв'язках задачі.» The response carries only the flag, not the blocking tasks, so the
  hint cannot name them.
- On a phone-width screen (under 40rem) only the icon stays, with the text visible to a screen
  reader (a board card is as wide on a phone as on a desktop, so a container query cannot tell them
  apart).
- The hint also sits next to the label as visually hidden text, so a screen reader reads it.
- The mark is not a link and takes no focus (no tab stop, no role); the card or the row stays one
  link, and the links in the dialog say what blocks the task.

## The task feed

- `link_added` and `link_removed` are history rows: a sentence in the form of the group, followed by
  a link `WEB-3 Title` to the other task: «<who> зазначив, що задача блокує», «… що задачу блокує»,
  «… пов'язав задачу з», «… позначив задачу дублікатом» (and the matching «прибрав зв'язок: …» for a
  removal). A task the reader cannot see shows «задачею, до якої немає доступу» without a link.

## Real time

- A `task:updated` of the project already refreshes the board, the list and the task queries; the
  links and the feed of the open task sit under the same key, so a link made in another tab shows in
  both tasks' dialogs and `isBlocked` marks on the board. No new event.
- An own echo is skipped as for every event; the mutation refreshes the own tab.

## Texts

All strings exist in `uk` and `en` under `tasks.links.*`, `tasks.blocked.*` and
`tasks.feed.events.link*`.
