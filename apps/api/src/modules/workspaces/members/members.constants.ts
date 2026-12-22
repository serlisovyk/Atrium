import { AVATAR_FILE_SELECT } from '@modules/platform/files/avatars'
import { WORKSPACE_WITH_ICON_SELECT } from '@modules/workspaces/access'

export const OWNER_CANNOT_LEAVE_MESSAGE = 'The owner cannot leave the workspace'

export const LEAVE_THROUGH_MCP_MESSAGE =
  'Leaving a workspace is not possible through MCP'

export const WORKSPACE_MEMBERS_LIMIT_MESSAGE =
  'The workspace has the most members it can have'

export const MEMBER_SELECT = {
  role: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      avatarFile: AVATAR_FILE_SELECT,
    },
  },
} as const

export const MEMBER_WORKSPACE_SELECT = {
  role: true,
  workspace: { select: WORKSPACE_WITH_ICON_SELECT },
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

export const MEMBER_WORKSPACE_ORDER = [{ createdAt: 'asc' }] as const
