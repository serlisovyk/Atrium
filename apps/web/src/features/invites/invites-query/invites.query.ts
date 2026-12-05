import { queryOptions } from '@tanstack/react-query'
import { invitesService } from '../invites-service'

export function invitesQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ['workspace', slug, 'invites'],
    queryFn: () => invitesService.list(slug),
  })
}
