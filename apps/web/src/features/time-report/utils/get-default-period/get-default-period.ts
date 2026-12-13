import type { TimeReportDays } from '@atrium/shared'
import { DEFAULT_PERIOD_DAYS } from '../../constants'
import { shiftDay } from '../shift-day'

export function getDefaultPeriod(today: string): TimeReportDays {
  const from = shiftDay(today, 1 - DEFAULT_PERIOD_DAYS)

  return { from, to: today }
}
