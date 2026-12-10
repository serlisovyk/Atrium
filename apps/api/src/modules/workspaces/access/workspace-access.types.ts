import type { WorkspaceRole } from '@atrium/shared'
import type { AuthRequest } from '@modules/identity/auth'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  MEMBERSHIP_SELECT,
  WORKSPACE_SELECT,
} from './workspace-access.constants'

export type WorkspaceRow = Prisma.WorkspaceGetPayload<
  SelectQuery<typeof WORKSPACE_SELECT>
>

export type WorkspaceMembership = Prisma.MembershipGetPayload<
  SelectQuery<typeof MEMBERSHIP_SELECT>
>

export interface WorkspaceContext {
  workspace: WorkspaceRow
  role: WorkspaceRole
}

export interface WorkspaceRequest extends AuthRequest {
  params: Record<string, unknown>
  workspace?: WorkspaceContext
}
