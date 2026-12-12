import type { z } from 'zod'
import type {
  analyticsCategoryCountSchema,
  analyticsCycleTimeSchema,
  analyticsPeriodSchema,
  analyticsPriorityCountSchema,
  analyticsSprintsSchema,
  analyticsWeekSchema,
  projectAnalyticsQuerySchema,
  projectAnalyticsResponseSchema,
} from '@/analytics/schemas'

export type ProjectAnalyticsQuery = z.infer<typeof projectAnalyticsQuerySchema>

export type AnalyticsPeriod = z.infer<typeof analyticsPeriodSchema>

export type AnalyticsCategoryCount = z.infer<typeof analyticsCategoryCountSchema>

export type AnalyticsPriorityCount = z.infer<typeof analyticsPriorityCountSchema>

export type AnalyticsWeek = z.infer<typeof analyticsWeekSchema>

export type AnalyticsCycleTime = z.infer<typeof analyticsCycleTimeSchema>

export type AnalyticsSprints = z.infer<typeof analyticsSprintsSchema>

export type ProjectAnalyticsResponse = z.infer<typeof projectAnalyticsResponseSchema>
