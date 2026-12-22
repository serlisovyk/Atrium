import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { projectToolSchema } from '@modules/tracker/projects/access'
import {
  createStatusToolSchema,
  deleteStatusToolSchema,
  reorderStatusToolSchema,
  updateStatusToolSchema,
} from './statuses.schema'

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
      'Add a status at the end of the board of a project. To place it elsewhere, call reorder-status next: to add one before Done, move it after the status that precedes Done. A status is chosen by its name, so give it one the project does not have yet. Only an owner or an admin.',
    inputSchema: createStatusToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
    annotations: { destructiveHint: false },
  })
}

export function StatusesUpdateTool() {
  return Tool({
    name: 'update-status',
    description:
      'Change the name, the color or the category of a status, chosen by its name. Send only what changes. Only an owner or an admin.',
    inputSchema: updateStatusToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
  })
}

export function StatusesReorderTool() {
  return Tool({
    name: 'reorder-status',
    description:
      'Move a status on the board: right after the status named in after, or to the first place without it. list-statuses gives the current order. Only an owner or an admin.',
    inputSchema: reorderStatusToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
  })
}

export function StatusesDeleteTool() {
  return Tool({
    name: 'delete-status',
    description:
      'Delete a status, chosen by its name. If it holds tasks, the trashed ones too, give moveTo. A project keeps at least one open status and one done status. Only an owner or an admin.',
    inputSchema: deleteStatusToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
    annotations: { destructiveHint: true },
  })
}
