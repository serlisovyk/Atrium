import type { WorkspaceRole } from '@atrium/shared'
import type { Prisma } from '@common/prisma'
import type { AuthRequest } from '@modules/auth'
import type { WORKSPACE_SELECT } from './workspaces.constants'

export type WorkspaceRow = Prisma.WorkspaceGetPayload<{
  select: typeof WORKSPACE_SELECT
}>

export interface WorkspaceContext {
  workspace: WorkspaceRow
  role: WorkspaceRole
}

export interface WorkspaceRequest extends AuthRequest {
  params: Record<string, unknown>
  workspace?: WorkspaceContext
}
