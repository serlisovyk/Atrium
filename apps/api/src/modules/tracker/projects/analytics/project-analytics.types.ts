import type { AnalyticsPeriod, StatusCategory } from '@atrium/shared'

export interface AnalyticsRange extends AnalyticsPeriod {
  weekStarts: string[]
}

export interface StatusCategoryRef {
  id: string
  category: StatusCategory
}
