# Task history

Spec for MY-499: every change of a task is written to its history. There is no read endpoint yet
(the timeline of a task is a later issue); no route, request or response of the API changes. Intent
is in `2026-12-07-tasks-design.md` ("Comments, labels and history"); the tasks are
`2026-12-08-tasks.md`.

## The event

One row per change: the task, who did it, the kind, what it was and what it became, when.

- `taskId`: the task; deleting the task (or its project) deletes its events.
- `actorId`: the user who did the action. A plain `uuid` column with no foreign key, like the audit
  log, so deleting an account never touches an event. It is the caller even when the change is
  indirect.
- `type` and the `before` / `after` JSON are in the table below; both are `null` where it says so.
- Events are never updated or deleted by the API; an event is written in the transaction of the
  change, so a failed change leaves none.

| `type`                | `before` and `after`                                  |
| --------------------- | ----------------------------------------------------- |
| `created`             | `null`, `null`                                        |
| `status_changed`      | `{ statusId, category }` (category is of that status) |
| `assignee_changed`    | `{ assigneeId }` (a user id or `null`)                |
| `priority_changed`    | `{ priority }`                                        |
| `due_date_changed`    | `{ dueDate }` (`YYYY-MM-DD` or `null`)                |
| `estimate_changed`    | `{ estimateMinutes }` (a number or `null`)            |
| `parent_changed`      | `{ parentId }` (a task id or `null`)                  |
| `title_changed`       | `{ title }`                                           |
| `description_changed` | `null`, `null` (no values: no diff)                   |

The kinds and the shapes are zod schemas in `packages/shared` (`taskEventSchema`), which the web app
reads when it shows the timeline. Labels, points and sprint get their kinds in the issues that add
them.

## When an event is written

- **Create**: one `created` event on the new task, nothing for the other fields it was created with.
  A subtask gets its own event; the parent gets none.
- **Change** (`PATCH`): one event per field whose value changed, in the order of the table. `title`
  and `priority` together are two events. A field sent with the value it already has writes nothing,
  so a change that alters nothing writes no event at all. The description is compared as stored
  (trimmed).
- **A status deleted with `moveTo`**: one `status_changed` event for each task that moved, the actor
  being the caller. Changing only the category of a status moves no task and writes no event.
- **An assignee cleared** because the user left the workspace, was removed from it, was demoted to
  guest, or as a guest was removed from the project: one `assignee_changed` event for each task,
  from that user to `null`, the actor being the caller (the user themselves on leaving).
- Deleting a task writes nothing: its history goes with it.

## Not in this change

A route that reads the history; the kinds of labels, points and sprints; real-time events; a trigger
that forbids updating or deleting an event.
