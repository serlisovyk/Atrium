import { DAYS_IN_WEEK, FIRST_MONDAY } from '../../constants'
import { addDays } from '../add-days'
import { formatDate } from '../format-date'

export function getWeekdays(locale: string) {
  return Array.from({ length: DAYS_IN_WEEK }, (_day, index) => {
    const date = addDays(FIRST_MONDAY, index)

    return {
      short: formatDate(date, locale, { weekday: 'short' }),
      long: formatDate(date, locale, { weekday: 'long' }),
    }
  })
}
