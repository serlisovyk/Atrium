import { toIsoDate } from '../to-iso-date'

export function getToday() {
  const now = new Date()

  return toIsoDate(
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
  )
}
