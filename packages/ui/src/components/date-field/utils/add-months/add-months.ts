import { parseIsoDate } from '../parse-iso-date'
import { toIsoDate } from '../to-iso-date'

export function addMonths(value: string, months: number) {
  const date = parseIsoDate(value)

  if (!date) return value

  const day = date.getUTCDate()

  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + months)

  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate()

  date.setUTCDate(Math.min(day, lastDay))

  return toIsoDate(date)
}
