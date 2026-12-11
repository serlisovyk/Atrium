import type { TimeEntry } from '@atrium/shared'

export function getTimeEntryAccess(
  canLog: boolean,
  userId: string | undefined,
  entry: TimeEntry,
) {
  return canLog && userId !== undefined && entry.author?.id === userId
}
