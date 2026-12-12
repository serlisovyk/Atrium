import { toIsoDate } from '../to-iso-date'

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseIsoDate(value: string) {
  const parts = ISO_DATE_PATTERN.exec(value)

  if (!parts) return undefined

  const [, year, month, day] = parts.map(Number)

  if (year === undefined || month === undefined || day === undefined) {
    return undefined
  }

  const date = new Date(Date.UTC(year, month - 1, day))

  return toIsoDate(date) === value ? date : undefined
}
