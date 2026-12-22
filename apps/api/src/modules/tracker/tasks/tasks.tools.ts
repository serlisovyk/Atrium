import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import {
  createTaskToolSchema,
  listTasksToolSchema,
  moveTaskToolSchema,
  taskToolSchema,
  updateTaskToolSchema,
} from './tasks.schema'

export function TasksListTool() {
  return Tool({
    name: 'list-tasks',
    description:
      'List the tasks of a project with filters, one page at a time, without their descriptions. total counts all that match. A task carries the ids of its status, assignee, labels and sprint: get-board names the statuses, list-members the people, list-labels the labels, list-sprints the sprints. A guest reads only the projects they were added to.',
    inputSchema: listTasksToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function TasksGetTool() {
  return Tool({
    name: 'get-task',
    description:
      'Read one task, such as WEB-12: all its fields with the description, its links and its first 100 subtasks. The history and the comments are not included. list-statuses names its statusId, list-members its assigneeId, list-labels its labelIds, list-sprints its sprintId. Read a task before changing its description: update-task needs its updatedAt.',
    inputSchema: taskToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function TasksCreateTool() {
  return Tool({
    name: 'create-task',
    description:
      'Create a task in a project. Without sprint a new task is in no sprint, a subtask in the sprint of its parent, so on a project with a running sprint a new task is in the backlog, not on the board: send sprint active to put it there. A subtask takes no sprint of its own. labels and sprint are names, see list-labels and list-sprints. Only an owner, an admin or a member.',
    inputSchema: createTaskToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_WRITE],
    annotations: { destructiveHint: false },
  })
}

export function TasksUpdateTool() {
  return Tool({
    name: 'update-task',
    description:
      'Change the fields of a task, such as WEB-12. Send only what changes. To change the description, read the task with get-task first. To change the status, use move-task. labels replaces all labels of the task: to add one, read the task with get-task and send its old names too, list-labels names its labelIds. sprint moves the task and its subtasks, null takes them out; a subtask takes no sprint, null included: change its parent. A guest cannot use it.',
    inputSchema: updateTaskToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_WRITE],
  })
}

export function TasksMoveTool() {
  return Tool({
    name: 'move-task',
    description:
      'Move a task, such as WEB-12, to the column of a status named by status: right after the task named in after or right before the one in before, at the end of the column without both. A guest moves only tasks assigned to them.',
    inputSchema: moveTaskToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_WRITE],
  })
}

export function TasksDeleteTool() {
  return Tool({
    name: 'delete-task',
    description:
      'Move a task and its subtasks to the trash of the project and stop their timers. They can be restored in the web app for 30 days, not through these tools. An owner or an admin deletes any task, a member only one they created.',
    inputSchema: taskToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_WRITE],
    annotations: { destructiveHint: true },
  })
}
