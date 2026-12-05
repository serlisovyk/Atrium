import { useQuery } from '@tanstack/react-query'
import { invitesQueryOptions } from '../../invites-query'

export function useInvites(slug: string) {
  return useQuery(invitesQueryOptions(slug))
}
