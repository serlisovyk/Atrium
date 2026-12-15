import type { TimeEntryRow } from '@modules/tracker/time-entries'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TASK_TIMER_SELECT, TIMER_REF_SELECT } from './task-timers.constants'

export type TaskTimerRow = Prisma.TaskTimerGetPayload<
  SelectQuery<typeof TASK_TIMER_SELECT>
>

export interface ClosedTimer {
  timer: TaskTimerRow
  entry: TimeEntryRow | null
}

export type TimerRef = Prisma.TaskTimerGetPayload<
  SelectQuery<typeof TIMER_REF_SELECT>
>

export interface TimerStart {
  userId: string
  projectId: string
  taskId: string
  date: string
}

export interface StartedTimer {
  closed: ClosedTimer[]
  row: TaskTimerRow
}

export type StopSource = 'request' | 'server'

export type NewTaskTimer = Prisma.TaskTimerUncheckedCreateInput
