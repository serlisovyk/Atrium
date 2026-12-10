import { STATUS_CATEGORY, STATUS_COLOR } from '@atrium/shared'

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
  createdAt: true,
  updatedAt: true,
} as const

export const PROJECT_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const

export const STATUS_SEED_SELECT = {
  name: true,
  color: true,
  category: true,
} as const

export const LABEL_SEED_SELECT = {
  name: true,
  nameKey: true,
  color: true,
} as const

export const DEFAULT_STATUSES = [
  { name: 'Backlog', color: STATUS_COLOR.GRAY, category: STATUS_CATEGORY.BACKLOG },
  { name: 'To do', color: STATUS_COLOR.BLUE, category: STATUS_CATEGORY.UNSTARTED },
  {
    name: 'In progress',
    color: STATUS_COLOR.YELLOW,
    category: STATUS_CATEGORY.STARTED,
  },
  { name: 'Review', color: STATUS_COLOR.PURPLE, category: STATUS_CATEGORY.STARTED },
  { name: 'Done', color: STATUS_COLOR.GREEN, category: STATUS_CATEGORY.DONE },
  { name: 'Canceled', color: STATUS_COLOR.RED, category: STATUS_CATEGORY.CANCELED },
] as const
