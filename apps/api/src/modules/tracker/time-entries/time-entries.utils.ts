import type { TimeEntry, UpdateTimeEntryRequest } from '@atrium/shared'
import type { UserSummary } from '@modules/identity/users'
import { toDateOnly } from '@shared/utils'
import type { TimeEntryRow } from './time-entries.types'

function toTimeEntryAuthor(account: UserSummary | undefined): TimeEntry['author'] {
  if (!account) return null

  const { id, name, avatarUrl } = account

  return { id, name, avatarUrl }
}

export function toTimeEntry(
  row: TimeEntryRow,
  account: UserSummary | undefined,
): TimeEntry {
  const { id, taskId, date, minutes, note, createdAt, updatedAt } = row

  return {
    id,
    taskId,
    author: toTimeEntryAuthor(account),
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
