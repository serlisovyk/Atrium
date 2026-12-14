import {
  projectAnalyticsResponseSchema,
  projectWorkloadResponseSchema,
} from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class AnalyticsService extends BaseService {
  summary(slug: string, key: string, weeks: number, timeZone: string) {
    return this.get(
      API_ROUTES.projectAnalytics(slug, key),
      projectAnalyticsResponseSchema,
      { params: { weeks, tz: timeZone } },
    )
  }

  workload(slug: string, key: string, weeks: number, timeZone: string) {
    return this.get(
      API_ROUTES.projectWorkload(slug, key),
      projectWorkloadResponseSchema,
      { params: { weeks, tz: timeZone } },
    )
  }
}

export const analyticsService = new AnalyticsService()
