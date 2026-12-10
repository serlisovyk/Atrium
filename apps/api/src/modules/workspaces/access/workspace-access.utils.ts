import { NotFoundException } from '@nestjs/common'
import { WORKSPACE_NOT_FOUND_MESSAGE } from './workspace-access.constants'
import type { WorkspaceContext, WorkspaceRequest } from './workspace-access.types'

export function getCurrentWorkspace({
  workspace,
}: WorkspaceRequest): WorkspaceContext {
  if (!workspace) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

  return workspace
}
