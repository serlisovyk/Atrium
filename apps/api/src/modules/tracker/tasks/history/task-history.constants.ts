import { TASK_EVENT_TYPE } from '@atrium/shared'
import type { TaskCycleStats } from './task-history.types'

export const EMPTY_CYCLE_STATS: TaskCycleStats = {
  tasks: 0,
  averageSeconds: null,
  medianSeconds: null,
}

export const TASK_CHART_EVENT_TYPES = [
  TASK_EVENT_TYPE.CREATED,
  TASK_EVENT_TYPE.STATUS_CHANGED,
  TASK_EVENT_TYPE.POINTS_CHANGED,
  TASK_EVENT_TYPE.SPRINT_CHANGED,
] as const

export const TASK_CHART_EVENT_SELECT = {
  taskId: true,
  type: true,
  before: true,
  after: true,
  createdAt: true,
} as const

export const TASK_EVENT_FEED_SELECT = {
  id: true,
  actorId: true,
  type: true,
  before: true,
  after: true,
  createdAt: true,
} as const

export const TASK_EVENT_TASK_SELECT = { taskId: true } as const

export const TASK_CHART_EVENT_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const
