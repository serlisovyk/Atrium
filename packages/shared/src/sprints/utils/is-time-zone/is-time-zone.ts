import { TIME_ZONE_NAME_PATTERN, TIME_ZONE_PROBE_LOCALE } from '../../constants'

export function isTimeZone(value: string): boolean {
  if (!TIME_ZONE_NAME_PATTERN.test(value)) return false

  try {
    new Intl.DateTimeFormat(TIME_ZONE_PROBE_LOCALE, { timeZone: value })

    return true
  } catch {
    return false
  }
}
