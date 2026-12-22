# Task watchers: who hears about a task

Spec for MY-593: a person watches a task to hear about its comments and status changes, whether or
not it is theirs. The button in the task dialog is MY-596; the API only.

## Watching

One row per person and task. A person is **watching** until they stop by hand; the row then stays
with a mark that they stopped, so that nothing brings them back by itself. Nothing is copied into
the row: it only says who and when.

| Route                                          | Answer                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| `PUT .../projects/:key/tasks/:number/watch`    | `204`; watching again is `204` too; watches again after an unwatch |
| `DELETE .../projects/:key/tasks/:number/watch` | `204`; unwatching what is not watched is `204` too                 |

`...` is `/api/v1/workspaces/:slug`. Both need a token (`401` without) and touch only the caller's
own row.

- The task is found by project key and number, as everywhere in `tasks`. A task the caller cannot
  open is `404`, the same answer as for one that does not exist: a project of another workspace, a
  project a guest was not added to, a stranger, a task in the trash. A guest watches only the tasks
  of the projects they were added to; an archived project's tasks can be watched too (it is a
  personal setting, not a change of the task).
- Unwatching a task that was never watched is remembered too: the person is not subscribed by a
  later comment of theirs.
- A path parameter that is malformed (`key`, `number`) is `400`.

## Who becomes a watcher by themselves

| Event                                                       | Watches                      |
| ----------------------------------------------------------- | ---------------------------- |
| a task is created                                           | its creator and its assignee |
| the assignee of a task is set or changed (edit, board move) | the new assignee             |
| a comment is added to a task                                | the author of the comment    |

- Only a person with no row yet is added. A person who unwatched is **not** brought back by any of
  these, and neither is one who is already watching changed. Only `PUT .../watch` watches again.
- The previous assignee stays a watcher when the task is reassigned.
- The answer to the request that created the task already shows the creator and the assignee as
  watching.
- A comment subscribes its author a moment after the request, so a read right after the comment may
  still show `false`.

## Recipients of notifications

`task_status_changed` and `task_commented` go to the **watchers** of the task, not to its assignee
and creator as before (they are watchers from the start). Everything else of the notification stays:
the author of the action gets nothing, a person who cannot open the project gets nothing, an unread
notification of the same type about the same task collapses, a task in the trash makes none.
`task_assigned` goes to the new assignee as before, a watcher or not. A person who comments watches
from then on, so they hear about the later comments and status changes. A person who unwatched by
hand stops hearing about comments and status changes of a task even if it is theirs, and still hears
about being assigned.

Tasks that existed before this change: the migration makes their creator, assignee and comment
authors watchers, so that nobody stops hearing about what they heard about.

## `isWatching` and `watcherCount`

Every answer that carries `isSaved` on a task carries `isWatching` (the caller watches it) and
`watcherCount` (how many people watch it, the ones who unwatched not counted): the task of
`GET .../tasks/:number`, `POST .../tasks`, `PATCH`, `.../move`, `.../restore` and the task from a
template, each task of `GET .../tasks`. A single task asks for both with two queries, a list with
two queries for all its ids, never one per row. The task that the socket events, the board, my tasks
and the search carry stays as it is: it is shared by people, `isWatching` is one person's.

## Losing access

A watch row of a person who may no longer open the task is deleted at the moment of the loss
(decision `notifications-deleted-on-access-loss`), the unwatched ones too:

- a member removed from a workspace, or leaving it (`member.removed`): the rows of that workspace's
  tasks go, the rest stay;
- a guest taken off a project (`project.guest-removed`): the rows of that project's tasks go;
- a member made a guest (`member.role-changed` with `isAccessRevoked`): the rows of the projects
  listed in the event go;
- a task deleted for good, a project, a workspace or an account deleted: the rows go with them
  (cascade).

Access that comes back does not bring them back, and the person starts as if they had never touched
the task.

## Not in this task

The button and the counter in the web app (MY-596), watching a project, a list of the watchers,
adding someone else as a watcher, a notification about being added, per-person settings of which
events to hear (MY-594, MY-595), mentions.
