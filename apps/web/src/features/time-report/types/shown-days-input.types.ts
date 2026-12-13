import type { Sprint, TimeReport, TimeReportDays } from '@atrium/shared'

export interface ShownDaysInput {
  customPeriod: TimeReportDays | null
  sprint: Sprint | null
  report: TimeReport | undefined
  defaultPeriod: TimeReportDays
}
