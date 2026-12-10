import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common'
import type { WorkspaceRole } from '@atrium/shared'
import { WorkspaceMemberGuard } from './workspace-member.guard'
import { WORKSPACE_ROLES_KEY } from './workspace-access.constants'

export function WorkspaceMember(...roles: WorkspaceRole[]) {
  return applyDecorators(
    UseGuards(WorkspaceMemberGuard),
    SetMetadata(WORKSPACE_ROLES_KEY, roles),
  )
}
