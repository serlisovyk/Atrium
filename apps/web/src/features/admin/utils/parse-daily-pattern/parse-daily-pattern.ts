import { DAILY_PATTERN, MAX_HOUR, MAX_MINUTE } from '../../constants'

export function parseDailyPattern(pattern: string) {
  const match = DAILY_PATTERN.exec(pattern)

  if (!match) return undefined

  const [, minute = '', hour = ''] = match

  if (Number(minute) > MAX_MINUTE || Number(hour) > MAX_HOUR) return undefined

  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
}
