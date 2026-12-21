import { getLocalDate } from '@shared/utils/get-local-date'

export function isOverdue(
  dueDate: string | null,
  closedAt: string | null,
  now: Date,
) {
  if (dueDate === null || closedAt !== null) return false

  return dueDate < getLocalDate(now)
}
