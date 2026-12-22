import { STATUS_CATEGORY } from '@atrium/shared'

export const STATUS_NOT_FOUND_MESSAGE = 'Status not found'

export const NO_STATUS_CHANGES_MESSAGE = 'Give a new name, color or category'

export const STATUS_REQUIRED_MESSAGE =
  'A project needs at least one open status and one done status'

export const MOVE_TO_INVALID_MESSAGE =
  'The status to move the tasks to is not another status of this project'

export const MOVE_TO_REQUIRED_MESSAGE =
  'The status holds tasks: name the status to move them to in moveTo'

export const AFTER_INVALID_MESSAGE =
  'The status to put this one after is not another status of this project'

export const STATUSES_LIMIT_MESSAGE = 'The project has the most statuses it can have'

export const NEW_TASK_CATEGORIES = [
  STATUS_CATEGORY.BACKLOG,
  STATUS_CATEGORY.UNSTARTED,
] as const

export const MOVE_TARGET_SELECT = { id: true, category: true } as const

export const RANKED_STATUS_SELECT = { id: true, rank: true } as const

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

export const STATUS_CATEGORY_SELECT = { category: true } as const

export const STATUS_RANK_SELECT = { rank: true } as const

export const STATUS_ORDER = [{ rank: 'asc' }, { id: 'asc' }] as const

export const STATUS_RANK_DESC_ORDER = [{ rank: 'desc' }, { id: 'desc' }] as const
