import { queryOptions } from '@tanstack/react-query'
import { workspacesService } from '../workspaces-service'

export const workspacesQueryOptions = queryOptions({
  queryKey: ['workspaces'],
  queryFn: () => workspacesService.list(),
})

export function workspaceQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ['workspace', slug],
    queryFn: () => workspacesService.open(slug),
  })
}
