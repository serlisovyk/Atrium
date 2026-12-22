import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { getTaskToolSchema, listTasksToolSchema } from './tasks.schema'

export function TasksListTool() {
  return Tool({
    name: 'list-tasks',
    description:
      'List the tasks of a project with filters, one page at a time, without their descriptions. total counts all that match. A task carries the ids of its status and assignee: get-board names the statuses, list-members the people. A guest reads only the projects they were added to.',
    inputSchema: listTasksToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function TasksGetTool() {
  return Tool({
    name: 'get-task',
    description:
      'Read one task, such as WEB-12: all its fields with the description, its links and its first 100 subtasks. The history and the comments are not included. list-statuses names its statusId, list-members its assigneeId. Read a task before changing its description: update-task needs its updatedAt.',
    inputSchema: getTaskToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
    annotations: { readOnlyHint: true },
  })
}
