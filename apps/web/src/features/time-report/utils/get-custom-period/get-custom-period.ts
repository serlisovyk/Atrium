import type { TimeReportDays } from '@atrium/shared'
import type { TimeReportSearch } from '../../types'

export function getCustomPeriod(search: TimeReportSearch): TimeReportDays | null {
  const { from, to } = search

  if (from === undefined || to === undefined) return null

  return { from, to }
}
