import type { UpdateTimeEntryRequest } from '@atrium/shared'

export function toTimeEntryChanges(changes: UpdateTimeEntryRequest) {
  const { date, ...rest } = changes

  if (date === undefined) return rest

  return { ...rest, date: new Date(date) }
}
