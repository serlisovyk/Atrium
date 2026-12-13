import { NotFoundException } from '@nestjs/common'
import type { WorkspaceRole } from '@atrium/shared'
import {
  WORKSPACE_EDITOR_ROLES,
  WORKSPACE_NOT_FOUND_MESSAGE,
} from './workspace-access.constants'
import type { WorkspaceContext, WorkspaceRequest } from './workspace-access.types'

export function getCurrentWorkspace({
  workspace,
}: WorkspaceRequest): WorkspaceContext {
  if (!workspace) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

  return workspace
}

export function isWorkspaceEditor(role: WorkspaceRole): boolean {
  const roles: readonly WorkspaceRole[] = WORKSPACE_EDITOR_ROLES

  return roles.includes(role)
}
