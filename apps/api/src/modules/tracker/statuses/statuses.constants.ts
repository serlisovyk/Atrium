import { STATUS_CATEGORY } from '@atrium/shared'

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

export const STATUS_BUS_EVENT = {
  CREATED: 'status.created',
  UPDATED: 'status.updated',
  MOVED: 'status.moved',
  DELETED: 'status.deleted',
} as const
