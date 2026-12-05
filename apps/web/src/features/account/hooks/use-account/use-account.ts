import { useQuery } from '@tanstack/react-query'
import { accountQueryOptions } from '../../account-query'

export function useAccount() {
  return useQuery(accountQueryOptions)
}
