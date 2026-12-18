import { WORKSPACE_SELECT } from '@modules/workspaces/access'

export const OWNER_CANNOT_LEAVE_MESSAGE = 'The owner cannot leave the workspace'

export const MEMBER_SELECT = {
  role: true,
  createdAt: true,
  user: { select: { id: true, name: true, email: true } },
} as const

export const MEMBER_WORKSPACE_SELECT = {
  role: true,
  workspace: { select: WORKSPACE_SELECT },
} as const

export const MEMBER_ORDER = [
  { role: 'asc' },
  { createdAt: 'asc' },
  { userId: 'asc' },
] as const

export const PROJECT_MEMBER_ORDER = [
  { user: { name: 'asc' } },
  { userId: 'asc' },
] as const

export const MEMBER_BUS_EVENT = {
  ROLE_CHANGED: 'member.role-changed',
  REMOVED: 'member.removed',
} as const
