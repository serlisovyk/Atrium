# Tasks: design

Date: 2026-12-07 · Status: approved

Marks: **[author]** is a decision the author made in the brainstorm on 2026-12-07. **[proposed]** is
Claude's call the author has not discussed; the author's approval of this spec confirms it, and the
plans build it as written.

## Intent

Phase 3 turns Atrium from a shell with members into a tool a team works in. A workspace holds
projects; a project holds tasks on a kanban board and in a list; a team that works in sprints plans
them with story points, tracks the time it spends and sees its velocity and burndown. Every change
reaches everyone looking at the same project at once.

It serves the portfolio (drag-and-drop, optimistic updates, real-time sync, own charts) and the
thesis (system and database structure, access control per project). It is also the base of the
personal planner of phase 4: the planner places a person's tasks by their time estimate, deadline
and priority, and needs to know when a task is done.

One phase, not split into a core and a scrum part **[author]**.

## Goals

- Two people in two browsers move cards, edit tasks and comment, and each sees the other's change
  without a reload.
- A team can run a sprint end to end: plan it from the backlog, start it, work the board, log time,
  complete it with the unfinished tasks carried over, and read velocity and burndown.
- Every task has what the planner needs: an estimate in time, a deadline, a priority and a status
  whose category says whether it is done.
- Everything works in Ukrainian and English, both themes, desktop width and 390 px, by keyboard.

## Non-goals

- File attachments on tasks: need file storage (S3 or MinIO); a later phase, not forgotten
  **[author]**.
- Bulk actions on several tasks at once: added later if testing shows the need **[author]**.
- Notifications of any kind ("you were assigned"): phase 6, with chat.
- Project templates: a new project may copy the statuses and labels of another one instead
  **[author]**.
- Dependencies between tasks (blocks, blocked by), custom fields, automations, recurring tasks,
  import from other trackers, a timeline or Gantt view **[proposed]**.
- Subtasks deeper than one level **[author]**.

## Anti-goals

- A board that lags behind the hand: a dragged card lands at once and does not jump back unless the
  server refused the move.
- Two sources of truth: the server decides, real-time events and optimistic updates patch the same
  TanStack Query cache (decision `tanstack-query-for-server-state`).
- A Jira clone with every option: each stage below is finished before the next one starts.

## Constraints

- About 15 hours a week; the phase is about 100 hours and aims at 2027-02-07. If the stages do not
  fit, the date moves and the order and the scope stay.
- The rules of `ai/rules/` hold: isolation answers `404` for what the person may not see, the error
  envelope, zod contracts in `@atrium/shared`, the API layout, TDD.
- The interface is Ukrainian first, English second.

## Approaches

Status of a task **[author]**:

| Approach                                                                             | Trade-off                                                                 | Outcome    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ---------- |
| Statuses set per project, each with a fixed category; the board columns are statuses | Free names for the team, one meaning for the planner, filters and sprints | **Chosen** |
| One fixed list of statuses for every project                                         | Simplest; a team cannot add "Review" or "QA"                              | Rejected   |
| Free board columns with no meaning                                                   | Flexible; nobody can tell that a task is done                             | Rejected   |

Real-time transport **[author]**: a Socket.IO gateway in `apps/api` with the Redis adapter, so more
than one API instance can share rooms; Redis joins the dev compose stack and CI. Rejected: native
WebSocket (reconnect, rooms and acknowledgements written by hand) and server-sent events (one-way,
presence would need a second channel).

Task description **[author]**: a textarea with a preview tab now, rendered by `react-markdown` (no
raw HTML, safe by default); CodeMirror replaces the textarea in phase 5, and documents and chat
reuse the same renderer. Rejected: CodeMirror now (phase 5 work done early, for one field).

Sprints **[author]**: inside a project, switched on in its settings; a project without sprints is a
plain board. Rejected: sprints across a workspace (a team spread over projects is rare here, and a
sprint board would mix statuses of different projects).

Charts **[author]**: velocity and burndown drawn as own SVG components, no chart library.

Drag-and-drop **[author]**: dnd-kit, with its keyboard sensor. Order: own fractional index strings
in `@atrium/shared`, written test-first.

## Stages

In this order; each ends shown in the browser. Each stage is a Linear milestone holding small
issues, one branch each (decision `small-issues-one-branch`); each issue gets its plan when it
starts.

| #   | Stage                        | Shown at the end                                                             |
| --- | ---------------------------- | ---------------------------------------------------------------------------- |
| 9   | Projects                     | Projects in the sidebar, create, rename, archive, guests added to a project  |
| 10  | Statuses and tasks           | Statuses of a project, tasks with every field, subtasks, the task dialog     |
| 11  | Board                        | Columns of statuses, drag-and-drop of cards and columns, optimistic updates  |
| 12  | Real-time                    | Changes and presence on the board reach other tabs, a removed member is out  |
| 13  | Comments, labels and history | Comments in markdown, coloured labels, the change history of a task          |
| 14  | List and filters             | The table view with filters in the address, "My tasks"                       |
| 15  | Sprints and points           | Story points, sprints, the sprint board, velocity and burndown               |
| 16  | Time tracking                | Manual entries and the timer, spent against estimate, the sprint time report |
| 17  | Templates                    | Task templates of a project, creating a task from one                        |

Two parts cross stages **[proposed]**: the task history is written from stage 10 on, with every task
change, and stage 13 only shows it, so the burndown of stage 15 has the whole past. Real-time events
start in stage 12 for what exists by then; each later stage sends the events of what it adds.

## Projects

- A project lives in one workspace: a name, a key, an optional description **[author]**.
- The key is 2 to 5 Latin capital letters, unique in the workspace, suggested from the name and
  fixed after creation, so `WEB-12` never changes its meaning **[proposed]**.
- Owner, admin and member see every project of the workspace. A guest sees only the projects they
  were added to; any other project answers `404` **[author]**.
- Guests come into the workspace by the invite links of phase 2, unchanged; a project's settings add
  and remove the workspace's guests. Inside a project a guest sees all of it: tasks, comments,
  history, time totals **[proposed]**.
- Archive hides a project from the sidebar and makes it read-only for everyone: no task changes,
  comments or time entries; a running timer on its task stops and saves; its tasks leave "My tasks".
  It stays in the projects list under "Archived", guests added to it still see it, and owner or
  admin can restore it. Delete removes it with everything in it, confirmed by typing the name; its
  key is free again **[proposed]**.
- Creating a project gives it the default statuses; the creator may copy the statuses and labels of
  another project of the workspace, archived ones included, once at creation **[author]**.
- The sidebar gets a "Projects" section with the active projects; the "Tasks" coming-soon item goes.
- Workspace audit log events: project created, renamed, archived, restored, deleted; guest added to
  or removed from a project. Task changes do not go to the audit log; they go to the task history.

## Statuses

- A status has a name, a colour, a position and a category: backlog, unstarted, started, done,
  canceled **[author]**.
- A new project gets Backlog · To do · In progress · Review · Done · Canceled, in those categories
  (Review is started).
- Statuses can be renamed, added, reordered and deleted. Deleting a status that holds tasks asks
  where to move them. A project always keeps at least one not-done status and one done status
  **[proposed]**.
- A new task gets the first status of the backlog or unstarted category.

## Tasks

- A task has a number unique in its project and never reused, shown as `KEY-<n>` **[author]**.
- Fields: title; description in markdown; status; one assignee or none **[author]**; deadline (a
  date); time estimate; priority (none, low, medium, high, urgent); story points; labels.
- The estimate is stored in minutes, in steps of 15, entered as `1h 30m` or `1г 30хв` **[author]**.
- Story points are one of 1, 2, 3, 5, 8, 13, or none **[author]**.
- The assignee is a person who can see the project.
- A subtask is a task with a parent in the same project; one level only: a subtask has no subtasks.
  The parent shows its progress as done subtasks out of all **[author]**.
- Points are set on top-level tasks only; a subtask follows its parent's sprint **[proposed]**.
- A subtask has its own status and assignee and is a card of its own on the board, in the list and
  in "My tasks", marked with its parent's key; moving the parent to done does not touch the subtasks
  **[proposed]**.
- A task keeps who created it; the rights of the roles table read the creator and the assignee of
  the task itself, a subtask included.
- A member removed from the workspace (or a guest removed from a project) is cleared as the assignee
  of its tasks; their comments, history and time entries stay under their name, and their running
  timer on such a task stops and saves **[proposed]**.
- A task opens in a dialog over the board or the list, with its own address: the link can be shared
  and "back" closes the dialog **[author]**.
- Delete is permanent and confirmed; deleting a parent deletes its subtasks **[proposed]**.

## Board

- One column per status, in the status order; cards ordered inside a column by a fractional index. A
  task has one rank in its project: the board, the backlog and a sprint all sort by it, so a task
  keeps its place when it moves between the backlog and a sprint **[proposed]**.
- Cards move inside and between columns by mouse, touch and keyboard; columns reorder the same way.
- A move is applied at once on the client and sent to the server; a refused move returns the card
  with a toast.
- With sprints on, the board shows the active sprint; without them, all tasks. Done and canceled
  tasks closed more than 14 days ago leave the board and stay in the list **[proposed]**.
- A card shows the key, the title, the assignee, the priority, the deadline, the labels, the points
  and the subtask progress, as space allows.

## Real-time

- One Socket.IO connection per tab, authenticated by the access token on the handshake; an expired
  token reconnects with a fresh one.
- Rooms: a project room joined while a project is open, a workspace room, a personal room. Joining a
  room checks the same access as the API; a removed member or a guest removed from a project is
  taken out of its rooms at once and the web app leaves the page with a toast.
- After a write is saved, the server sends an event to the room; the web app patches or invalidates
  the TanStack Query cache. The tab that made the change ignores its own echo.
- Presence: the avatars of the people who have the project open, on the board and the list.

## Comments, labels and history

- Comments in markdown, newest last; the author edits and deletes their own, owner and admin delete
  any; an edited comment is marked **[proposed]**.
- Labels belong to a project: a name and a colour from a fixed palette that keeps contrast in both
  themes. A task has any number of labels.
- The history of a task lists who changed what and when: created, status, assignee, priority,
  deadline, estimate, points, sprint, parent, labels, title, description (without a diff). It is
  shown with the comments in one timeline in the task dialog.

## List and filters

- A table of the project's tasks: key, title, status, assignee, priority, deadline, estimate,
  points, sprint, labels; sortable by any of them.
- Filters: status or category, assignee, label, priority, sprint, deadline (overdue, this week,
  none); a text search by title and key. Filters and sorting live in the address, validated by a zod
  schema.
- Filtering and paging happen on the server.
- "My tasks" in the workspace sidebar: the person's tasks across the projects of the workspace,
  grouped by status category.

## Sprints and points

- A project switches sprints on in its settings **[author]**.
- A sprint has a name ("Sprint <n>" by default), a start and an end date and an optional goal. It is
  planned, active or completed; one active sprint at a time, any number planned.
- Planning: tasks move between the backlog (no sprint) and a sprint; the sprint shows its total
  points.
- Completing a sprint moves its unfinished tasks to a planned sprint or the backlog, chosen in the
  completion dialog, and keeps the committed and completed points of the sprint.
- Committed points are the sprint's points at its start; a task added or re-pointed later raises the
  scope line of the burndown, not the committed figure. Completed points are the points of the
  sprint's tasks in a done category at its completion **[proposed]**.
- Velocity: committed against completed points of the last completed sprints.
- Burndown: the remaining points of the active sprint per day against the ideal line, computed from
  the task history.

## Time tracking

- A time entry: a person, a task, minutes, a date, an optional note; added by hand or by the timer
  **[author]**.
- One running timer per person across all workspaces; starting another stops the first. The header
  shows the running timer with its task and a stop button. A stop under one minute saves nothing
  **[author]**.
- A person edits and deletes only their own entries **[author]**.
- A manual entry is any whole number of minutes from 1; the 15-minute step is for estimates only.
  Time can be logged on a task of a completed sprint, not on a task of an archived project. The
  running timer is a row on the server with its start time, so every tab and device shows it
  **[proposed]**.
- Dates (deadline, entry date, "overdue", "this week", the days of the burndown) are calendar dates
  in the browser's time zone; phase 4 brings a time zone on the account **[proposed]**.
- The task shows spent against estimate. The sprint report shows time per person and for the team
  within the sprint dates on the sprint's tasks.
- Totals per task are seen by everyone who sees the task; time per person is seen by owner and admin
  and by the person themself **[author]**.

## Templates

- A task template belongs to a project: a name and the values it fills: title prefix, description,
  labels, priority, estimate, points.
- "New task" offers the project's templates; the created task is an ordinary task, not linked to the
  template.

## Roles

**[proposed]**, on top of the roles of phase 2.

| Action                                                       | owner | admin | member          | guest                     |
| ------------------------------------------------------------ | ----- | ----- | --------------- | ------------------------- |
| See a project                                                | all   | all   | all             | added ones                |
| Create, rename, archive a project; guests; statuses; sprints | yes   | yes   | no              | no                        |
| Delete a project                                             | yes   | no    | no              | no                        |
| Create and edit tasks, subtasks, labels, templates; move     | yes   | yes   | yes             | no                        |
| Change the status of a task                                  | yes   | yes   | yes             | assigned to them          |
| Delete a task                                                | yes   | yes   | created by them | no                        |
| Comment                                                      | yes   | yes   | yes             | yes                       |
| Plan, start, complete sprints                                | yes   | yes   | yes             | no                        |
| Log time                                                     | yes   | yes   | yes             | on tasks assigned to them |
| See time per person                                          | all   | all   | own             | own                       |

"Sprints" in the second row is switching them on for a project. The API enforces every row; the web
app hides what a role cannot do.

## Testing

- Test-first for every service, guard, hook and component; the fractional index and the estimate
  parser as pure functions with their edge cases.
- API integration tests on Postgres and Redis: a stranger and a guest not added get `404`; a guest's
  limits; status deletion with tasks; sprint completion carry-over; a socket cannot join a room it
  may not see; a removed member is taken out of rooms.
- Playwright: moving a card on the board, seen in a second browser context.

## Left to the builder

- The database schema, endpoint and event names, the route file layout.
- The visual design of the board, the card, the dialog, the list and the charts, within the tokens.
- How the burndown is computed from the history, and the label palette.
- How the client tells its own echo apart, and when long ranks are rebalanced.

## Decisions to record

With the plan of the issue that builds each: statuses with categories; Socket.IO with the Redis
adapter; dnd-kit and own fractional indexes; `react-markdown` for markdown; sprints per project;
attachments and bulk actions deferred. The design spec's phase 3 is updated to this scope.
