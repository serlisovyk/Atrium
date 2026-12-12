import { TIME_REPORT_DAYS_MAX, TIME_REPORT_MS_PER_DAY } from '../../constants'
import type { TimeReportDays } from '../../types'

export function isTimeReportPeriod(days: TimeReportDays): boolean {
  const { from, to } = days

  const gap = Math.round(
    (Date.parse(to) - Date.parse(from)) / TIME_REPORT_MS_PER_DAY,
  )

  return gap >= 0 && gap < TIME_REPORT_DAYS_MAX
}
