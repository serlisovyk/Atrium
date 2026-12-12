import type { UpdateTimeEntryRequest } from '@atrium/shared'
import type { TimeEntryRow } from '@modules/tracker/time-entries'
import { toDateOnly } from '@shared/utils'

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
