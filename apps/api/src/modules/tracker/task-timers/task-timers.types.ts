import type { TimeEntry, Timer } from '@atrium/shared'
import type { TimeEntryRow } from '@modules/tracker/time-entries'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  TASK_TIMER_SELECT,
  TIMER_REF_SELECT,
  TIMER_STOP_SOURCE,
} from './task-timers.constants'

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

export interface TimerIdRow {
  id: string
}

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

export type StopSource = (typeof TIMER_STOP_SOURCE)[keyof typeof TIMER_STOP_SOURCE]

export type NewTaskTimer = Prisma.TaskTimerUncheckedCreateInput

export interface TaskTimerStartedPayload {
  userId: string
  timer: Timer
}

export interface TaskTimerStoppedPayload {
  userId: string
  taskId: string
  projectId: string
  entry: TimeEntry | null
  source: StopSource
}

export interface TaskTimerDiscardedPayload {
  userId: string
  taskId: string
}
