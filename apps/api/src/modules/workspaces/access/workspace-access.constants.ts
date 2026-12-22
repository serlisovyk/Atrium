import { WORKSPACE_ROLE } from '@atrium/shared'
import { ICON_FILE_SELECT } from '@modules/platform/files/icons'

export const MEMBER_NOT_FOUND_MESSAGE = 'Member not found'

export const WORKSPACE_NOT_FOUND_MESSAGE = 'Workspace not found'

export const WORKSPACE_FORBIDDEN_MESSAGE = 'Your role does not allow this'

export const MEMBERSHIP_KEY_SEPARATOR = '|'

export const WORKSPACE_ROLES_KEY = 'workspaceRoles'

export const WORKSPACE_EDITOR_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
] as const

export const NON_GUEST_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
] as const

export const WORKSPACE_SELECT = {
  id: true,
  name: true,
  slug: true,
  createdAt: true,
} as const

export const WORKSPACE_WITH_ICON_SELECT = {
  ...WORKSPACE_SELECT,
  iconFile: ICON_FILE_SELECT,
} as const

export const VIEWING_MEMBERSHIP_SELECT = {
  userId: true,
  workspaceId: true,
  role: true,
  projects: { select: { projectId: true } },
} as const

export const MEMBERSHIP_SELECT = { id: true, role: true } as const

export const WORKSPACE_CONTEXT_SELECT = {
  role: true,
  workspace: { select: WORKSPACE_SELECT },
} as const
