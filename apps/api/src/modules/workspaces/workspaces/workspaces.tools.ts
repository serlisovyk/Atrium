import { Tool } from '@nestjs/mcp'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import {
  createWorkspaceToolSchema,
  updateWorkspaceToolSchema,
  workspaceAuditToolSchema,
  workspaceToolSchema,
} from './workspaces.schema'

export function WorkspacesListTool() {
  return Tool({
    name: 'list-my-workspaces',
    description:
      'List the workspaces the token owner is a member of: name, slug and their role. The slug names a workspace in the other tools.',
    scopes: [ACCESS_TOKEN_SCOPE.WORKSPACES_READ],
    annotations: { readOnlyHint: true },
  })
}

export function WorkspacesGetTool() {
  return Tool({
    name: 'get-workspace',
    description: 'Get one workspace of the token owner: name, slug and their role.',
    inputSchema: workspaceToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.WORKSPACES_READ],
    annotations: { readOnlyHint: true },
  })
}

export function WorkspacesCreateTool() {
  return Tool({
    name: 'create-workspace',
    description: 'Create a workspace. The token owner becomes its owner.',
    inputSchema: createWorkspaceToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.WORKSPACES_WRITE],
    annotations: { destructiveHint: false },
  })
}

export function WorkspacesUpdateTool() {
  return Tool({
    name: 'update-workspace',
    description:
      'Rename a workspace or change its slug. Only its owner and admins may. Send only what changes.',
    inputSchema: updateWorkspaceToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.WORKSPACES_WRITE],
  })
}

export function WorkspacesAuditTool() {
  return Tool({
    name: 'get-workspace-audit',
    description:
      'Read the audit log of a workspace: who changed its members, projects and settings and when. Only its owner and admins may.',
    inputSchema: workspaceAuditToolSchema,
    scopes: [ACCESS_TOKEN_SCOPE.WORKSPACES_READ],
    annotations: { readOnlyHint: true },
  })
}
