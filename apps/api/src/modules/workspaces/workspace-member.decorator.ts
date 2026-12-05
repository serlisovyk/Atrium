import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common'
import type { Workspace } from '@atrium/shared'
import { WorkspaceMemberGuard } from './workspace-member.guard'
import { WORKSPACE_ROLES_KEY } from './workspaces.constants'

export function WorkspaceMember(...roles: Workspace['role'][]) {
  return applyDecorators(
    UseGuards(WorkspaceMemberGuard),
    SetMetadata(WORKSPACE_ROLES_KEY, roles),
  )
}
