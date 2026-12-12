import { DAYS_IN_WEEK } from '../../constants'
import { addDays } from '../add-days'
import { addMonths } from '../add-months'
import { getWeekday } from '../get-weekday'

export function getMovedDate(value: string, key: string) {
  switch (key) {
    case 'ArrowLeft':
      return addDays(value, -1)
    case 'ArrowRight':
      return addDays(value, 1)
    case 'ArrowUp':
      return addDays(value, -DAYS_IN_WEEK)
    case 'ArrowDown':
      return addDays(value, DAYS_IN_WEEK)
    case 'PageUp':
      return addMonths(value, -1)
    case 'PageDown':
      return addMonths(value, 1)
    case 'Home':
      return addDays(value, -getWeekday(value))
    case 'End':
      return addDays(value, DAYS_IN_WEEK - 1 - getWeekday(value))
    default:
      return undefined
  }
}
