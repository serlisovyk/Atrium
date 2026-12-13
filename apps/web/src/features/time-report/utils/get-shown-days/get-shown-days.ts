import type { TimeReportDays } from '@atrium/shared'
import type { ShownDaysInput } from '../../types'

export function getShownDays(input: ShownDaysInput): TimeReportDays {
  const { customPeriod, sprint, report, defaultPeriod } = input

  if (customPeriod) return customPeriod

  if (sprint === null) return defaultPeriod

  if (report) return { from: report.period.from, to: report.period.to }

  return { from: sprint.startDate ?? '', to: sprint.endDate ?? '' }
}
