import { useQueries } from '@tanstack/react-query'
import { statusesQueryOptions } from '@features/tasks'

export function useMyTaskStatuses(slug: string, projectKeys: readonly string[]) {
  const results = useQueries({
    queries: projectKeys.map((projectKey) => statusesQueryOptions(slug, projectKey)),
  })

  const getStatuses = (projectKey: string) => {
    const index = projectKeys.indexOf(projectKey)

    return results[index]?.data?.statuses
  }

  return { getStatuses }
}
