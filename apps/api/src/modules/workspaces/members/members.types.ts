import type { z } from 'zod'
import type { AuditEventType, WorkspaceRole } from '@atrium/shared'
import type { ClosedTimer } from '@modules/tracker/task-timers'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  changeMemberRoleToolSchema,
  listMembersToolSchema,
  removeMemberToolSchema,
} from './members.schema'
import type { MEMBER_SELECT, MEMBER_WORKSPACE_SELECT } from './members.constants'

export type MemberRow = Prisma.MembershipGetPayload<
  SelectQuery<typeof MEMBER_SELECT>
>

export type MemberWorkspaceRow = Prisma.MembershipGetPayload<
  SelectQuery<typeof MEMBER_WORKSPACE_SELECT>
>

export interface LockedMembership {
  workspaceId: string
  role: WorkspaceRole
}

export interface MembershipRemoval {
  type: AuditEventType
  workspaceId: string
  userId: string
  role: WorkspaceRole
  actorId: string
}

export interface MembershipWithdrawal {
  workspaceId: string
  userId: string
  actorId: string
  resyncProjectIds: string[]
  closedTimers: ClosedTimer[]
}

export interface MemberRoleChangedPayload {
  workspaceId: string
  userId: string
  resyncProjectIds: string[]
  isAccessRevoked: boolean
  projectIds: string[]
}

export interface MemberRemovedPayload {
  workspaceId: string
  userId: string
  actorId: string
  resyncProjectIds: string[]
  projectIds: string[]
}

export type ListMembersToolInput = z.infer<typeof listMembersToolSchema>

export type RemoveMemberToolInput = z.infer<typeof removeMemberToolSchema>

export type ChangeMemberRoleToolInput = z.infer<typeof changeMemberRoleToolSchema>
