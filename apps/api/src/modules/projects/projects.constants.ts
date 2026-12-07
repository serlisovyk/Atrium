import { WORKSPACE_ROLE } from '@atrium/shared'

export const PROJECT_NOT_FOUND_MESSAGE = 'Project not found'

export const KEY_TAKEN_MESSAGE = 'Key is already taken'

export const PROJECT_FULL_ACCESS_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
] as const

export const PROJECT_SELECT = {
  id: true,
  name: true,
  key: true,
  description: true,
  archivedAt: true,
  createdAt: true,
  updatedAt: true,
} as const

export const PROJECT_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const
