# The task feed in the task dialog

Spec for MY-519: under the fields of a task, one feed of its history events and its comments, with a
form to write a comment. The endpoints are `2026-12-09-task-feed.md` and
`2026-12-09-task-comments.md`, the events `2026-12-09-realtime-events.md`. The author's answers of
2026-12-09 are built in.

## The feed

- It sits in the task dialog after the fields, the subtasks and «Видалити задачу». A heading
  «Активність» names the section.
- Order: older at the top, newer at the bottom, next to the form. The API gives pages newest first;
  the web reverses them. «Показати раніші» at the top of the list loads the next older page and
  shows only while the API has one (`nextCursor`); the button is disabled with a spinner while it
  loads.
- Pending shows a skeleton list, a failed load the `LoadError` with a retry, a task with no entries
  a short empty text. (A task always has «створено», so the empty state is a safety net.)
- Time is relative in the interface language («2 год тому», «щойно», `Intl.RelativeTimeFormat`,
  short style), inside a `<time datetime>` whose `title` is the full date and time.

## Events

A compact row: the actor's name, the text, the time. An actor whose account is gone is «Видалений
користувач». The text has no grammatical gender (a name has none we can know): «Ada · змінено
статус: To do → In progress».

| Kind                  | Text (uk)                                                                                    |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `created`             | створено задачу                                                                              |
| `status_changed`      | змінено статус: A → B (a deleted status: «Видалений статус»)                                 |
| `assignee_changed`    | призначено виконавця: X; знято виконавця; змінено виконавця: X → Y                           |
| `priority_changed`    | змінено пріоритет: A → B (the same names as the field)                                       |
| `due_date_changed`    | встановлено дедлайн: D; знято дедлайн; змінено дедлайн: D → E                                |
| `estimate_changed`    | встановлено оцінку: E; знято оцінку; змінено оцінку: E → F (`1г 30хв`)                       |
| `parent_changed`      | задачу зроблено підзадачею; задачу відокремлено від батьківської; змінено батьківську задачу |
| `title_changed`       | змінено назву: «A» → «B»                                                                     |
| `description_changed` | оновлено опис                                                                                |
| `labels_changed`      | додано мітки: A; прибрано: B (one side only when the other is empty)                         |

The English texts say the same (`changed the status: A → B`). An assignee who is `null` in an event
that still has an id is «Видалений користувач».

## Comments

- A card: avatar with initials, the name, the time, «змінено» when `editedAt` is set (the `title` of
  the mark is the edit time), the text rendered by the shared `Markdown`, the actions.
- **Form** under the feed, shown unless the project is archived: a textarea «Коментар» with the Edit
  / Preview switch of the description field (the same renderer), a «Надіслати» button. `Ctrl+Enter`
  (`Cmd+Enter` on a Mac) in the textarea sends. An empty or whitespace-only text is the field error
  of the form; after a send the form is emptied and the new comment shows (the request resolves
  after the feed refetched). A failed send shows the form error and keeps the text.
- **Edit** (the author only): a pencil button turns the card into the same form with the text,
  «Зберегти» and «Скасувати»; a successful save, or cancel, turns it back. Another person's comment
  has no pencil.
- **Delete**: a bin button for the author, and for an owner and an admin on any comment; it opens a
  confirm dialog («Видалити коментар?»), the comment goes after the confirmation; a failure shows an
  error under the card.
- An archived project: no form, no edit and no delete (the API answers `409`); the feed itself is
  readable.
- A guest sees the feed and may write, edit and delete their own comments, as the API allows.

## Live

- `comment:created|updated|deleted` of this task refresh the feed. The feed's key is under the
  project's task key, so every `task:*` event of the project (the existing handler) and every own
  task change refreshes it too: a status change by someone else shows a new row at once. An own echo
  is skipped by `useSocketEvents`.
- After a reconnect the open queries are refetched (existing), the feed included.

## Keyboard and layout

- Every control is a real button with a name; the textarea has a visible label. The mode switch,
  edit and delete work from the keyboard.
- At 390 px the cards and the form take the dialog width, with no horizontal scroll; long words in a
  comment wrap.

## Not in this change

Photos in avatars (MY-554), mentions, reactions, replies, a live "n minutes ago" tick, scrolling to
the new entry, unread marks.
