import { TIME_ZONE_PROBE_LOCALE } from '../../constants'

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat(TIME_ZONE_PROBE_LOCALE, { timeZone: value })

    return true
  } catch {
    return false
  }
}
