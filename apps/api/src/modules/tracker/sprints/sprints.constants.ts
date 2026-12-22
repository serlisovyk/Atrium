import { SPRINT_STATE } from '@atrium/shared'

export const SPRINT_NOT_FOUND_MESSAGE = 'Sprint not found'

export const SPRINT_NOT_OPEN_MESSAGE =
  'The sprint is not a planned or an active sprint of this project'

export const SPRINT_ALREADY_ACTIVE_MESSAGE =
  'The project already has an active sprint: complete it first'

export const SPRINT_MOVE_TO_MESSAGE =
  'The sprint to move the open tasks to must be another planned sprint of this project'

export const SPRINTS_DISABLED_MESSAGE = 'Sprints are switched off in this project'

export const SPRINT_DATES_ORDER_MESSAGE = 'The end of the sprint is before its start'

export const SPRINT_STATE_MESSAGE = 'The state of the sprint does not allow this'

export const SPRINTS_LIMIT_MESSAGE = 'The project has the most sprints it can have'

export const NO_ACTIVE_SPRINT_MESSAGE =
  'The project has no running sprint: start one in the web app or name a planned sprint'

export const SPRINT_DEFAULT_NAME_PREFIX = 'Sprint'

export const ACTIVE_SPRINT_NAME = SPRINT_STATE.ACTIVE

export const SPRINT_SELECT = {
  id: true,
  number: true,
  name: true,
  goal: true,
  startDate: true,
  endDate: true,
  state: true,
  startPoints: true,
  completedPoints: true,
  createdAt: true,
  updatedAt: true,
} as const

export const SPRINT_REF_SELECT = { id: true, name: true } as const

export const SPRINT_ORDER = [{ number: 'asc' }] as const

export const SPRINT_LATEST_ORDER = [{ number: 'desc' }] as const
