import type { WorkspaceRole } from '@atrium/shared'
import type { AuthRequest } from '@modules/identity/auth'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { WORKSPACE_SELECT } from './workspaces.constants'

export type WorkspaceRow = Prisma.WorkspaceGetPayload<
  SelectQuery<typeof WORKSPACE_SELECT>
>

export interface WorkspaceContext {
  workspace: WorkspaceRow
  role: WorkspaceRole
}

export interface WorkspaceRequest extends AuthRequest {
  params: Record<string, unknown>
  workspace?: WorkspaceContext
}
