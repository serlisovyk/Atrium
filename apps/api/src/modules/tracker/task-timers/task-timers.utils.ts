import type { TimeEntry, Timer } from '@atrium/shared'
import type { NewTimeEntry, TimeEntryRow } from '@modules/tracker/time-entries'
import { MS_PER_MINUTE } from '@shared/constants'
import { toDateOnly } from '@shared/utils'
import type {
  StopSource,
  TaskTimerRow,
  TaskTimerStoppedPayload,
} from './task-timers.types'

export function toTimer(row: TaskTimerRow): Timer {
  const { id, date, startedAt, task } = row

  return {
    id,
    startedAt: startedAt.toISOString(),
    date: toDateOnly(date),
    task: {
      id: task.id,
      number: task.number,
      title: task.title,
      projectId: task.projectId,
      projectKey: task.project.key,
      workspaceSlug: task.project.workspace.slug,
    },
  }
}

export function toWholeMinutes(startedAt: Date, stoppedAt: Date): number {
  return Math.floor((+stoppedAt - +startedAt) / MS_PER_MINUTE)
}

export function findPresented(
  row: TimeEntryRow | null,
  presented: ReadonlyMap<string, TimeEntry>,
): TimeEntry | null {
  if (!row) return null

  return presented.get(row.id) ?? null
}

export function toTimeEntryInputs(
  timers: readonly TaskTimerRow[],
  stoppedAt: Date,
): NewTimeEntry[] {
  return timers.flatMap((timer) => {
    const minutes = toWholeMinutes(timer.startedAt, stoppedAt)

    if (minutes < 1) return []

    return [
      {
        taskId: timer.taskId,
        authorId: timer.userId,
        date: new Date(toDateOnly(timer.date)),
        minutes,
        note: '',
      },
    ]
  })
}

export function toStoppedPayload(
  timer: TaskTimerRow,
  entry: TimeEntry | null,
  source: StopSource,
): TaskTimerStoppedPayload {
  const { userId, taskId, task } = timer

  return { userId, taskId, projectId: task.projectId, entry, source }
}
