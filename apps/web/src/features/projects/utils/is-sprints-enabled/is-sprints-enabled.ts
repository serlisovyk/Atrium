import type { QueryClient } from '@tanstack/react-query'
import { projectQueryOptions } from '../../queries'

export function isSprintsEnabled(
  queryClient: QueryClient,
  slug: string,
  key: string,
) {
  const { queryKey } = projectQueryOptions(slug, key)

  const project = queryClient.getQueryData(queryKey)?.project

  return project?.sprintsEnabled === true
}
