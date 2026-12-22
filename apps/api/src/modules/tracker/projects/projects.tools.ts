import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import {
  createProjectToolSchema,
  listProjectsToolSchema,
  updateProjectToolSchema,
} from './projects.schema'
import { projectToolSchema } from './access'

export function ProjectsListTool() {
  return Tool({
    name: 'list-projects',
    description:
      'List the projects of a workspace with their names, keys and archived dates. A guest gets only the projects they were added to.',
    inputSchema: listProjectsToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function ProjectsGetTool() {
  return Tool({
    name: 'get-project',
    description: 'Get one project of a workspace by its key.',
    inputSchema: projectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_READ],
    annotations: { readOnlyHint: true },
  })
}

export function ProjectsCreateTool() {
  return Tool({
    name: 'create-project',
    description:
      'Create a project in a workspace. Only an owner or an admin of the workspace.',
    inputSchema: createProjectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
    annotations: { destructiveHint: false },
  })
}

export function ProjectsUpdateTool() {
  return Tool({
    name: 'update-project',
    description:
      'Change the name, the description or the sprints of a project. Send only what changes. Only an owner or an admin.',
    inputSchema: updateProjectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
  })
}

export function ProjectsArchiveTool() {
  return Tool({
    name: 'archive-project',
    description:
      'Archive a project: it becomes read-only and its running timers stop. It can be restored. Only an owner or an admin.',
    inputSchema: projectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
    annotations: { destructiveHint: true },
  })
}

export function ProjectsRestoreTool() {
  return Tool({
    name: 'restore-project',
    description: 'Restore an archived project. Only an owner or an admin.',
    inputSchema: projectToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_WRITE],
    annotations: { destructiveHint: false },
  })
}
