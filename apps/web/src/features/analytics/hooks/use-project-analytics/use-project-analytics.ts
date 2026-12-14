import { useWorkspace } from '@features/workspaces'
import { useAnalyticsQuery } from '../../queries'
import { useAnalyticsSearch } from '../use-analytics-search'

export function useProjectAnalytics(projectKey: string) {
  const { slug } = useWorkspace()

  const { weeks, changeWeeks } = useAnalyticsSearch()

  const { analytics, isPending, isError, refetch } = useAnalyticsQuery(
    slug,
    projectKey,
    weeks,
  )

  const isFailed = isError && analytics === undefined

  return {
    weeks,
    analytics,
    isPending,
    isFailed,
    changeWeeks,
    refetch: () => {
      void refetch()
    },
  }
}
