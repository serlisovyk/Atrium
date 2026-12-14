import { ANALYTICS_WEEKS_DEFAULT } from '@atrium/shared'
import { ANALYTICS_PERIODS } from '../../constants'
import type { AnalyticsSearch } from '../../types'

export function parseAnalyticsSearch(raw: Record<string, unknown>): AnalyticsSearch {
  const { weeks: value } = raw

  const isWeeksValue = typeof value === 'number' || typeof value === 'string'

  const weeks = ANALYTICS_PERIODS.find((period) => {
    return isWeeksValue && String(period) === String(value)
  })

  if (weeks === ANALYTICS_WEEKS_DEFAULT) return { weeks: undefined }

  return { weeks }
}
