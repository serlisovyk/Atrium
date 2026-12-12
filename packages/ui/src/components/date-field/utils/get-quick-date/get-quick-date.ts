import type { DateQuickAction } from '@ui/types'
import { DAYS_IN_WEEK } from '../../constants'
import { addDays } from '../add-days'
import { getWeekday } from '../get-weekday'

export function getQuickDate(action: DateQuickAction, today: string) {
  switch (action) {
    case 'today':
      return today
    case 'tomorrow':
      return addDays(today, 1)
    case 'nextMonday':
      return addDays(today, DAYS_IN_WEEK - getWeekday(today))
    case 'inOneWeek':
      return addDays(today, DAYS_IN_WEEK)
  }
}
