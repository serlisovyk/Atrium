import { MS_PER_HOUR } from '@shared/constants'

export const FORGOTTEN_TIMER_MS = 12 * MS_PER_HOUR

export const TASK_TIMER_SELECT = {
  id: true,
  userId: true,
  taskId: true,
  date: true,
  startedAt: true,
  task: {
    select: {
      id: true,
      number: true,
      title: true,
      projectId: true,
      project: {
        select: { key: true, workspace: { select: { slug: true } } },
      },
    },
  },
} as const

export const TIMER_REF_SELECT = { userId: true, taskId: true } as const

export const TIMER_CONFLICT_MESSAGE =
  'Another request has just started a timer for this person'

export const TASK_TIMER_BUS_EVENT = {
  STARTED: 'timer.started',
  STOPPED: 'timer.stopped',
  DISCARDED: 'timer.discarded',
} as const
