import {
  DATE_ONLY_LENGTH,
  DAY_FORMAT_LOCALE,
  DAYS_PER_WEEK,
  MONDAY_OFFSET_OF_SUNDAY,
  MS_PER_DAY,
} from '@shared/constants'

export function toDateOnly(date: Date): string
export function toDateOnly(date: Date | null): string | null
export function toDateOnly(date: Date | null): string | null {
  if (date === null) return null

  return date.toISOString().slice(0, DATE_ONLY_LENGTH)
}

export function toDayOf(timeZone: string): (date: Date) => string {
  const format = new Intl.DateTimeFormat(DAY_FORMAT_LOCALE, {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  return (date) => format.format(date)
}

export function addDays(day: string, count: number): string {
  const shifted = new Date(Date.parse(day) + count * MS_PER_DAY)

  return toDateOnly(shifted)
}

export function toWeekStart(day: string): string {
  const weekday = new Date(Date.parse(day)).getUTCDay()

  const sinceMonday = (weekday + MONDAY_OFFSET_OF_SUNDAY) % DAYS_PER_WEEK

  return addDays(day, -sinceMonday)
}
