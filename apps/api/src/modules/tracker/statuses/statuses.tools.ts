import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'
import { createStatusToolSchema } from './statuses.schema'

export function StatusesListTool() {
  return Tool({
    name: 'list-statuses',
    description:
      'List the statuses of a project, the columns of its board, in board order, with their names, categories and colors. A guest reads only the projects they were added to.',
    inputSchema: projectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function StatusesCreateTool() {
  return Tool({
    name: 'create-status',
    description:
      'Add a status at the end of the board of a project. A status is chosen by its name, so give it one the project does not have yet. Only an owner or an admin.',
    inputSchema: createStatusToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
    annotations: { destructiveHint: false },
  })
}
