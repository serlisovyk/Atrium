import type { TimeEntryRow } from '@modules/tracker/time-entries'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TASK_TIMER_SELECT } from './task-timers.constants'

export type TaskTimerRow = Prisma.TaskTimerGetPayload<
  SelectQuery<typeof TASK_TIMER_SELECT>
>

export interface ClosedTimer {
  timer: TaskTimerRow
  entry: TimeEntryRow | null
}
