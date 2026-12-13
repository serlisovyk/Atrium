import { DATE_ONLY_LENGTH, DAY_FORMAT_LOCALE, MS_PER_DAY } from '@shared/constants'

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

function toOffsetOf(timeZone: string, instant: number): number {
  const format = new Intl.DateTimeFormat(DAY_FORMAT_LOCALE, {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const parts = Object.fromEntries(
    format.formatToParts(instant).map(({ type, value }) => [type, Number(value)]),
  )

  const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = parts

  const wallClock = Date.UTC(year, month - 1, day, hour, minute, second)

  return wallClock - instant
}

export function toDayStart(day: string, timeZone: string): Date {
  const utcMidnight = Date.parse(day)

  const firstGuess = utcMidnight - toOffsetOf(timeZone, utcMidnight)

  return new Date(utcMidnight - toOffsetOf(timeZone, firstGuess))
}
