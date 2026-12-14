import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { getTimeZone } from '@shared/utils/get-time-zone'
import { analyticsService } from '../analytics-service'

export function useAnalyticsQuery(slug: string, key: string, weeks: number) {
  const timeZone = getTimeZone()

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectAnalytics(slug, key, weeks, timeZone),
    queryFn: () => analyticsService.summary(slug, key, weeks, timeZone),
    placeholderData: keepPreviousData,
  })

  return { analytics: data?.analytics, isPending, isError, refetch }
}

export function useWorkloadQuery(
  slug: string,
  key: string,
  weeks: number,
  isEnabled: boolean,
) {
  const timeZone = getTimeZone()

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectWorkload(slug, key, weeks, timeZone),
    queryFn: () => analyticsService.workload(slug, key, weeks, timeZone),
    placeholderData: keepPreviousData,
    enabled: isEnabled,
  })

  return { workload: data?.workload, isPending, isError, refetch }
}
