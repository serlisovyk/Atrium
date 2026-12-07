export const PROJECT_NOT_FOUND_MESSAGE = 'Project not found'

export const KEY_TAKEN_MESSAGE = 'Key is already taken'

export const PROJECT_ARCHIVED_MESSAGE = 'Project is archived'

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
