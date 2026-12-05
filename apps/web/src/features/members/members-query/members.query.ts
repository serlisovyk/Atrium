import { queryOptions } from '@tanstack/react-query'
import { membersService } from '../members-service'

export function membersQueryOptions(slug: string) {
  return queryOptions({
    queryKey: ['workspace', slug, 'members'],
    queryFn: () => membersService.list(slug),
  })
}
