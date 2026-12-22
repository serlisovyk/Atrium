# The board: columns and cards

Spec for MY-504: the project page shows a kanban board instead of the temporary list. The data is
`GET .../board` (`2026-12-08-board-api.md`), the dialog a card opens is `2026-12-08-task-dialog.md`,
the create dialog is `2026-12-08-project-tasks.md`. Moving cards by drag is the next issue; here the
board only reads. The author decided the narrow card and the paging (2026-12-09).

## Columns

- One column for each status of the project, in the order of the statuses, empty ones included: a
  project with no tasks still shows its columns. A column has a header and a list of cards.
- The header: the colour dot of the status, its name (the heading of the column), the number of
  cards in it, and the button «+» named «Додати задачу: <status>».
- The cards stand in the order of the board answer (rank, then id). Subtasks are cards too.
- An empty column says «Немає задач» in its body.
- The board scrolls sideways when the columns do not fit; the page itself does not. The scroll area
  can be reached and scrolled with the keyboard.
- Tasks closed more than 14 days ago are not on the board (the API leaves them out); they stay
  reachable by their address.

## Cards

A card shows, when it has it:

- the key (`WEB-12`) and the title; the title is the link to the task and the whole card is its
  click area, so a click opens the dialog of the task and `Enter` on the focused card does too; a
  link opens in a new tab;
- the assignee as an avatar;
- the priority, unless it is «Без пріоритету», as a flag with its name; «Терміновий» is in the
  danger colour;
- the deadline as a date; a deadline in the past on a task that is not closed is marked as overdue
  (danger colour and the text «прострочено» for assistive technology);
- the progress of the subtasks as `2/5`, when there are any;
- for a subtask, the label «Підзадача WEB-12» with the key of its parent; when the parent is not on
  the board (closed long ago), only «Підзадача».

The estimate is not on the card. Points and labels come with later issues.

The narrow card: when a card is narrower than about 14rem, the priority and the deadline show as
icons with the same accessible name and a title; the key, the title, the avatar, the overdue mark
and the subtask progress stay.

## «+» in a column

- Opens the create dialog (`2026-12-08-project-tasks.md`) with the status of that column chosen; the
  person can still change it. The new task appears at the end of that column.
- The header button «Нова задача» and the key `C` open the same dialog with the default status, as
  before.
- «+» is offered to the same people as the header button: an owner, an admin and a member, in an
  active project. A guest and an archived project have no «+».

## Loading, error

- Loading: a row of grey column placeholders with card placeholders in them (`Skeleton`), one
  `status` named «Завантаження задач»; no spinner. The header button stays.
- A failed load is the `LoadError` with a retry that reloads the board and the members.
- The dialog route keeps working over the board.

## Narrow screens

At 390 px wide no part of the page scrolls sideways except the board. The columns page one by one: a
column is almost as wide as the screen, the next one peeks out, and a swipe or the arrow keys stop
at each column, one at a time. From 48rem the columns have a fixed width and the page is full width:
the board has no maximum width of the content column.

## Schemes

Light and dark use the tokens only, the status colours of both themes included.
