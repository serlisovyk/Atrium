import { DAYS_IN_WEEK } from '../../constants'
import { parseIsoDate } from '../parse-iso-date'

export function getWeekday(value: string) {
  const sundayBased = parseIsoDate(value)?.getUTCDay() ?? 1

  return (sundayBased + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK
}
