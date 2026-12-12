import type { QueryClient } from '@tanstack/react-query'
import { workspaceQueryOptions } from '../../queries'

export function getWorkspaceRole(queryClient: QueryClient, slug: string) {
  const { queryKey } = workspaceQueryOptions(slug)

  return queryClient.getQueryData(queryKey)?.workspace.role
}
