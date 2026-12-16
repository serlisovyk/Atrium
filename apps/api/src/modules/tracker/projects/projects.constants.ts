export const PROJECT_NOT_FOUND_MESSAGE = 'Project not found'

export const STATUS_SOURCE_NOT_FOUND_MESSAGE =
  'There is no project with this key to copy the statuses from'

export const KEY_TAKEN_MESSAGE = 'Key is already taken'

export const PROJECT_ARCHIVED_MESSAGE = 'Project is archived'

export const PROJECT_KEY_MISMATCH_MESSAGE =
  'The key does not match the key of the project'

export const PROJECT_SELECT = {
  id: true,
  name: true,
  key: true,
  description: true,
  archivedAt: true,
  sprintsEnabled: true,
  createdAt: true,
  updatedAt: true,
} as const

export const PROJECT_LIST_SELECT = {
  ...PROJECT_SELECT,
  _count: { select: { tasks: { where: { deletedAt: null } } } },
} as const

export const PROJECT_REF_SELECT = { id: true, name: true, key: true } as const

export const PROJECT_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const

export const PROJECT_BUS_EVENT = {
  CREATED: 'project.created',
  UPDATED: 'project.updated',
  ARCHIVED: 'project.archived',
  RESTORED: 'project.restored',
  DELETED: 'project.deleted',
} as const
