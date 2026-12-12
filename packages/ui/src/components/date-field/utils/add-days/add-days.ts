import { parseIsoDate } from '../parse-iso-date'
import { toIsoDate } from '../to-iso-date'

export function addDays(value: string, days: number) {
  const date = parseIsoDate(value)

  if (!date) return value

  date.setUTCDate(date.getUTCDate() + days)

  return toIsoDate(date)
}
