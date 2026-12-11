import {
  WORKSPACE_ROLE,
  type TimeEntry,
  type TaskFeedUser,
  type UpdateTimeEntryRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import type { TimeEntryRow } from '@modules/tracker/time-entries'
import { toDateOnly } from '@shared/utils'
import type { TaskAccessRow } from '../tasks.types'

export function toTimeEntry(
  row: TimeEntryRow,
  author: TaskFeedUser | null,
): TimeEntry {
  const { id, taskId, date, minutes, note, createdAt, updatedAt } = row

  return {
    id,
    taskId,
    author,
    date: toDateOnly(date),
    minutes,
    note,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function canLogTime(
  role: WorkspaceRole,
  userId: string,
  { assigneeId }: TaskAccessRow,
): boolean {
  return role !== WORKSPACE_ROLE.GUEST || assigneeId === userId
}

export function isUnchanged(
  entry: TimeEntryRow,
  changes: UpdateTimeEntryRequest,
): boolean {
  const { date, minutes, note } = changes

  const isSameDate = date === undefined || date === toDateOnly(entry.date)
  const isSameMinutes = minutes === undefined || minutes === entry.minutes
  const isSameNote = note === undefined || note === entry.note

  return isSameDate && isSameMinutes && isSameNote
}
