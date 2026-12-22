# Spec: a subtask stays in the sprint of its parent

A subtask is always in the sprint of its parent. These are the ways that broke it.

## Changing a subtask

`PATCH .../tasks/:number` with a `sprintId` for a task that is a subtask after the request answers
`422 NOT_FOR_SUBTASK`, whether the value is an id or `null` and whether the parent is in a sprint.
Nothing is changed. "After the request" counts a `parentId` sent with it:

| The request                              | Answer                           |
| ---------------------------------------- | -------------------------------- |
| subtask, `sprintId: null`                | `422`                            |
| `parentId: <task>` with `sprintId: null` | `422`, as with an id             |
| `parentId: null` with `sprintId: null`   | `200`, detached and in no sprint |
| subtask, no `sprintId`                   | `200`, the sprint stays          |
| ordinary task, `sprintId: null`          | `200`, its subtasks leave too    |

The MCP tool `update-task` with `sprint: null` answers the same error.

Creating a subtask is unchanged: `sprintId` defaults to `null`, so `null` there means "none sent"
and the subtask takes the sprint of its parent.

## Restoring a subtask

A subtask restored from the trash on its own takes the current sprint of its parent, with a
`sprint_changed` event when it differs: the parent may have moved while the subtask was in the
trash.

## Completing a sprint

Every subtask of a moved task goes with it, one that is outside the completed sprint too, with an
event of its own. `movedCount` counts it.

## Existing rows

No data migration: a row that differs is aligned when the parent's sprint is set again (a change of
the parent, completing its sprint).
