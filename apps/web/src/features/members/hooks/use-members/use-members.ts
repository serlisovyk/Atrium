import { useQuery } from '@tanstack/react-query'
import { membersQueryOptions } from '../../members-query'

export function useMembers(slug: string) {
  return useQuery(membersQueryOptions(slug))
}
