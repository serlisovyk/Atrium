import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { projectToolSchema } from '../projects.schema'
import { projectGuestToolSchema } from './project-guests.schema'

export function ProjectGuestsListTool() {
  return Tool({
    name: 'list-project-guests',
    description:
      'List the guests added to a project, with their names and emails. Only an owner or an admin.',
    inputSchema: projectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function ProjectGuestsAddTool() {
  return Tool({
    name: 'add-project-guest',
    description:
      'Add a guest of the workspace to a project by email: the guest then sees the project. Only an owner or an admin.',
    inputSchema: projectGuestToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
    annotations: { destructiveHint: false },
  })
}

export function ProjectGuestsRemoveTool() {
  return Tool({
    name: 'remove-project-guest',
    description:
      'Remove a guest from a project by email: they lose the project and its tasks are no longer assigned to them. Only an owner or an admin.',
    inputSchema: projectGuestToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
    annotations: { destructiveHint: true },
  })
}
