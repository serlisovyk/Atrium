import { MANAGER_ROLES, useWorkspace } from '@features/workspaces'
import { useWorkloadQuery } from '../../queries'
import { useAnalyticsSearch } from '../use-analytics-search'

export function useAnalyticsWorkload(projectKey: string) {
  const { slug, role } = useWorkspace()

  const { weeks } = useAnalyticsSearch()

  const isVisible = MANAGER_ROLES.includes(role)

  const { workload, isPending, isError, refetch } = useWorkloadQuery(
    slug,
    projectKey,
    weeks,
    isVisible,
  )

  const isFailed = isError && workload === undefined

  return {
    workload,
    isVisible,
    isPending,
    isFailed,
    refetch: () => {
      void refetch()
    },
  }
}
