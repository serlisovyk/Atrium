import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

export const MANAGEABLE_ROLES: Record<WorkspaceRole, readonly WorkspaceRole[]> = {
  [OWNER]: [ADMIN, MEMBER, GUEST],
  [ADMIN]: [MEMBER, GUEST],
  [MEMBER]: [],
  [GUEST]: [],
}

export const MEMBER_NOT_FOUND_MESSAGE = 'Member not found'

export const OWNER_CANNOT_LEAVE_MESSAGE = 'The owner cannot leave the workspace'

export const MEMBER_SELECT = {
  role: true,
  createdAt: true,
  user: { select: { id: true, name: true, email: true } },
} as const

export const MEMBER_ORDER = [
  { role: 'asc' },
  { createdAt: 'asc' },
  { userId: 'asc' },
] as const
