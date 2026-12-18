The board is the main view of a project: a column is a status, a card is a task.

## Columns and cards

The columns follow the order of the statuses. The header of a column has its name, the number of cards and a "+" button that creates a task with this status right away; if the project has templates, there is also a "From a template…" item beside it. A guest and an archived project have no button. A card shows the key, the title, the labels, the priority, the deadline and the assignee; following the title opens the task.

## Moving with the mouse

Drag a card to another column: the status of the task changes. Drag it inside a column: the order of the cards changes. If saving fails, the app shows an error message.

## Moving with a finger

On a touch screen press and hold a card for about a quarter of a second, then drag. A short touch opens the task, and a swipe right after the touch scrolls the strip of columns.

## Moving with the keyboard

1. Press `Tab` until you reach the title of a card.
2. `Space` picks the card up.
3. The up and down arrows move it inside the column, the left and right arrows to the neighbouring column.
4. `Space` puts the card down, `Escape` cancels the move.

A screen reader announces every step: which card was picked up, what it is over, and in which column and at which position it was put down. The owner and admins move columns the same way: `Tab` to the title of a column, `Space`, the left and right arrows one place per press, `Space` puts it down.

## Who may move what

- The owner, admins and members: any card.
- A guest: only the cards of the tasks assigned to them.
- Only the owner and admins reorder the columns.
- In an archived project nothing is moved.

## The "My tasks" board

The "My tasks" page has a board view (the "List" and "Board" switch at the top): four columns, "Backlog", "Not started", "In progress" and "Done", with your tasks from every project. The column follows the category of the task's status, and "Done" holds done and canceled tasks together. A card also shows the project of its task. Moving works as on a project board, with three differences:

- the task gets the first status, by order, of the target category in **its own project**: different projects may give different statuses;
- if the task's project has no status of that category, the column is blocked while you drag a card, and says so;
- the order of cards inside a column does not change: a column is always sorted by deadline and then by key, so a move within a column does nothing.

## The backlog

The "Backlog" view exists in a project only when sprints are turned on in its settings. Without sprints the switch has no such option, and an address with `?view=backlog` shows the ordinary board. The backlog has a block for every active and planned sprint (by number), and below them the open tasks that belong to no sprint. A task moves between the blocks with the menu on its row; the point sums of the blocks update at once.
