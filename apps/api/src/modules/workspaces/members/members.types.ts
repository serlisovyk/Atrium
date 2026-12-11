import type { AuditEventType, WorkspaceRole } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { MEMBER_SELECT, MEMBER_WORKSPACE_SELECT } from './members.constants'

export type MemberRow = Prisma.MembershipGetPayload<
  SelectQuery<typeof MEMBER_SELECT>
>

export type MemberWorkspaceRow = Prisma.MembershipGetPayload<
  SelectQuery<typeof MEMBER_WORKSPACE_SELECT>
>

export interface MembershipRemoval {
  type: AuditEventType
  workspaceId: string
  userId: string
  role: WorkspaceRole
  actorId: string
}
