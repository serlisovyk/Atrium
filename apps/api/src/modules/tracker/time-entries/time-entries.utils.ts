import type { TimeEntry, UpdateTimeEntryRequest } from '@atrium/shared'
import { toDateOnly } from '@shared/utils'
import type { TimeEntryRow } from './time-entries.types'

export function toTimeEntry(
  row: TimeEntryRow,
  authorName: string | undefined,
): TimeEntry {
  const { id, taskId, date, minutes, note, createdAt, updatedAt } = row

  return {
    id,
    taskId,
    author: authorName === undefined ? null : { id: row.authorId, name: authorName },
    date: toDateOnly(date),
    minutes,
    note,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  }
}

export function toTimeEntryChanges(changes: UpdateTimeEntryRequest) {
  const { date, ...rest } = changes

  if (date === undefined) return rest

  return { ...rest, date: new Date(date) }
}
