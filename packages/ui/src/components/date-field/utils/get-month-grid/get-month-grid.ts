import { DAYS_IN_WEEK, WEEKS_IN_GRID } from '../../constants'
import { addDays } from '../add-days'
import { getWeekday } from '../get-weekday'

export function getMonthGrid(value: string) {
  const firstOfMonth = `${value.slice(0, 7)}-01`
  const start = addDays(firstOfMonth, -getWeekday(firstOfMonth))

  return Array.from({ length: WEEKS_IN_GRID }, (_week, weekIndex) => {
    return Array.from({ length: DAYS_IN_WEEK }, (_day, dayIndex) => {
      return addDays(start, weekIndex * DAYS_IN_WEEK + dayIndex)
    })
  })
}
