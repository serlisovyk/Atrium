import { ICON_FILE_SELECT } from '@modules/platform/files/icons'
import { ACTIVE_TASK } from '@modules/tracker/tasks/active'

export const STATUS_SOURCE_NOT_FOUND_MESSAGE =
  'There is no project with this key to copy the statuses from'

export const KEY_TAKEN_MESSAGE = 'Key is already taken'

export const PROJECTS_LIMIT_MESSAGE =
  'The workspace has the most projects it can have'

export const PROJECT_ARCHIVED_MESSAGE = 'Project is archived'

export const PROJECT_KEY_MISMATCH_MESSAGE =
  'The key does not match the key of the project'

export const NO_PROJECT_CHANGES_MESSAGE =
  'Give at least one of name, description and sprintsEnabled'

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

export const PROJECT_WITH_ICON_SELECT = {
  ...PROJECT_SELECT,
  iconFile: ICON_FILE_SELECT,
} as const

export const PROJECT_LIST_SELECT = {
  ...PROJECT_WITH_ICON_SELECT,
  _count: { select: { tasks: { where: ACTIVE_TASK } } },
} as const

export const PROJECT_ICON_SELECT = { id: true, iconFile: ICON_FILE_SELECT } as const

export const PROJECT_REF_SELECT = { id: true, name: true, key: true } as const

export const PROJECT_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const
