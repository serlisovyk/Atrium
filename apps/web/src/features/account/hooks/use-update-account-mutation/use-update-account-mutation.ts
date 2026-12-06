import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpdateAccountRequest } from '@atrium/shared'
import { SESSION_QUERY_KEY } from '@shared/session'
import { accountQueryOptions } from '../../account-query'
import { accountService } from '../../account-service'

export function useUpdateAccountMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: UpdateAccountRequest) => {
      return accountService.updateAccount(request)
    },
    onSuccess: (response) => {
      queryClient.setQueryData(SESSION_QUERY_KEY, response.user)
      queryClient.setQueryData(accountQueryOptions.queryKey, response)
    },
  })
}
