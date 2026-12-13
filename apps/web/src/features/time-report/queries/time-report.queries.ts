import { useQuery } from '@tanstack/react-query'
import type { TimeReportDays } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { getTimeZone } from '@shared/utils/get-time-zone'
import { timeReportService } from '../time-report-service'

export function useSprintTimeReportQuery(
  slug: string,
  key: string,
  sprintId: string,
  isEnabled: boolean,
) {
  const timeZone = getTimeZone()

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectSprintTimeReport(slug, key, sprintId, timeZone),
    queryFn: () => timeReportService.sprint(slug, key, sprintId, timeZone),
    enabled: isEnabled,
  })

  return { report: data?.report, isPending, isError, refetch }
}

export function useTimeReportQuery(
  slug: string,
  key: string,
  days: TimeReportDays,
  isEnabled: boolean,
) {
  const { from, to } = days

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectTimeReport(slug, key, from, to),
    queryFn: () => timeReportService.period(slug, key, days),
    enabled: isEnabled,
  })

  return { report: data?.report, isPending, isError, refetch }
}
