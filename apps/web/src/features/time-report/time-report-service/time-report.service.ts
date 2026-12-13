import { timeReportResponseSchema, type TimeReportDays } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class TimeReportService extends BaseService {
  sprint(slug: string, key: string, sprintId: string, timeZone: string) {
    return this.get(
      API_ROUTES.projectSprintTimeReport(slug, key, sprintId),
      timeReportResponseSchema,
      { params: { tz: timeZone } },
    )
  }

  period(slug: string, key: string, days: TimeReportDays) {
    const { from, to } = days

    return this.get(
      API_ROUTES.projectTimeReport(slug, key),
      timeReportResponseSchema,
      {
        params: { from, to },
      },
    )
  }
}

export const timeReportService = new TimeReportService()
