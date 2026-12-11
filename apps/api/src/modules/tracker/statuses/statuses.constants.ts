import { STATUS_CATEGORY, STATUS_COLOR } from '@atrium/shared'

export const STATUS_NOT_FOUND_MESSAGE = 'Status not found'

export const STATUS_REQUIRED_MESSAGE =
  'A project needs at least one open status and one done status'

export const MOVE_TO_INVALID_MESSAGE =
  'The status to move the tasks to is not another status of this project'

export const MOVE_TO_REQUIRED_MESSAGE =
  'The status holds tasks: name the status to move them to'

export const MOVE_TARGET_SELECT = { id: true, category: true } as const

export const AFTER_INVALID_MESSAGE =
  'The status to put this one after is not another status of this project'

export const RANKED_STATUS_SELECT = { id: true, rank: true } as const

export const STATUS_ORDER = [{ rank: 'asc' }, { id: 'asc' }] as const

export const STATUS_SELECT = {
  id: true,
  name: true,
  color: true,
  category: true,
} as const

export const STATUS_SEED_SELECT = {
  name: true,
  color: true,
  category: true,
} as const

export const NEW_TASK_STATUS_SELECT = { id: true, category: true } as const

export const NEW_TASK_CATEGORIES = [
  STATUS_CATEGORY.BACKLOG,
  STATUS_CATEGORY.UNSTARTED,
] as const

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
