# MCP tools of tasks

**Behavior change (new MCP tools).** An AI client with a personal access token reads the tasks and
the board of a project and creates, changes, moves and deletes tasks. The endpoint, the token and
the errors are those of the MCP endpoint spec (`2026-12-21-my-544-api-mcp-endpoint.md`).

## Tools

`slug` is the workspace slug, `key` the project key. `task` names a task by the key of its project
and its number (`WEB-12`); letter case and spaces around the hyphen or the whole value do not
matter. No input takes an id. The result is the JSON of the REST answer as one text item, with the
differences of "Size of the answers"; `delete-task` answers no content.

| Tool          | Scope         | Roles                | Hint        |
| ------------- | ------------- | -------------------- | ----------- |
| `list-tasks`  | `tasks:read`  | any member           | read-only   |
| `get-board`   | `tasks:read`  | any member           | read-only   |
| `get-task`    | `tasks:read`  | any member           | read-only   |
| `create-task` | `tasks:write` | owner, admin, member | additive    |
| `update-task` | `tasks:write` | any member           |             |
| `move-task`   | `tasks:write` | any member           |             |
| `delete-task` | `tasks:write` | owner, admin, member | destructive |

The rules inside a role are those of REST: a guest changes only the status of a task assigned to
them (so `update-task` is closed to them, `move-task` is not), a member deletes only their own
tasks, a guest reads only the projects they were added to.

| Tool          | Input                                                               |
| ------------- | ------------------------------------------------------------------- |
| `list-tasks`  | `slug`, `key` and the filters below                                 |
| `get-board`   | `slug`, `key`, `sprint?`                                            |
| `get-task`    | `slug`, `task`                                                      |
| `create-task` | `slug`, `key`, `title` and the fields below, `status?`              |
| `update-task` | `slug`, `task`, `title?` and the fields below, `expectedUpdatedAt?` |
| `move-task`   | `slug`, `task`, `status`, `after?`, `before?`                       |
| `delete-task` | `slug`, `task`                                                      |

- The fields of a task: `description`, `assignee` (email), `dueDate` (`YYYY-MM-DD`),
  `estimateMinutes` (a multiple of 15, at most 2400), `priority`, `points`, `parent` (`WEB-3`, of
  the same project). `update-task` takes `null` to clear `assignee`, `dueDate`, `estimateMinutes`,
  `points` and `parent`. Labels and sprints are not taken: they have no tools yet. A new task is in
  no sprint, a subtask in the sprint of its parent.
- `update-task` does not change the status: `move-task` does. With no field to change it is refused.
- `update-task` with `description` needs `expectedUpdatedAt`, the `updatedAt` of `get-task`.
- `list-tasks` filters: `status` (one name), `category` (list), `assignee` (`me`, `none` or an
  email), `priority` (list), `deadline` (list; `overdue` and `thisWeek` need `today`), `sprint`
  (list of `none`, `active`, `all`), `search`, `sort`, `direction`, `page` (1), `pageSize` (50, at
  most 100).
- `get-task` answers `{ task, links, subtasks }`, without the history and the comments.
- `move-task` puts the task in the column of `status`: right after `after`, right before `before`,
  at the end without both. A neighbour is a task of the target column.
- `delete-task` moves the task and its subtasks to the trash and stops their timers, as REST; the
  web app restores them for 30 days.

## Size of the answers

A description holds up to 20000 characters and a board has no page, so:

- the tasks of `list-tasks`, of `get-board` and the subtasks of `get-task` come without
  `description`;
- `list-tasks` is always one page;
- `get-board` holds the first 30 cards of each column, in board order, and `hiddenTaskCounts`: the
  number of cards left out by status id;
- `get-task` holds the first 100 subtasks by number; `task.subtaskProgress.total` counts all.

## Errors

A tool error (`isError`) carries the message of the service; a token without the scope answers HTTP
`403`, a call without a token `401`.

| Case                                  | Message                                               |
| ------------------------------------- | ----------------------------------------------------- |
| a wrong form of a task                | names the form, `WEB-12`                              |
| an unknown task, a trashed one too    | `Task not found`                                      |
| a parent or a neighbour elsewhere     | names that it must be a task of the same project      |
| no status with the name, several ones | as the status tools                                   |
| an unknown email, one of an outsider  | `Member not found`                                    |
| a description without the version     | tells to read the task with `get-task` first          |
| a stale `expectedUpdatedAt`           | tells to read the task again and send its `updatedAt` |
| a workspace the user is not in        | `Workspace not found`                                 |
| a project the guest is not in         | `Project not found`                                   |
| a role the tool does not allow        | `Your role does not allow this`                       |
| the rest (archived, a wrong parent)   | as REST                                               |

The message of `TASK_EDIT_CONFLICT` changes in the REST answer too (it now says what to do); its
code and `details` do not.
