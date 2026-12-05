import { queryOptions } from '@tanstack/react-query'
import { accountService } from '../account-service'

export const accountQueryOptions = queryOptions({
  queryKey: ['account'],
  queryFn: () => accountService.getAccount(),
})
