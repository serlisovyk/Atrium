import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ChangePasswordRequest, UpdateAccountRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { accountService } from '../account-service'

export function useAccountQuery() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.ACCOUNT,
    queryFn: () => accountService.getAccount(),
  })

  return { user: data?.user, isLoading: isPending, isError, refetch }
}

export function useUpdateAccountMutation() {
  const queryClient = useQueryClient()

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (request: UpdateAccountRequest) => {
      return accountService.updateAccount(request)
    },
    onSuccess: (response) => {
      queryClient.setQueryData(API_QUERY_KEYS.SESSION, response.user)
      queryClient.setQueryData(API_QUERY_KEYS.ACCOUNT, response)
    },
  })

  return { updateAccount: mutateAsync, isLoading: isPending }
}

export function useChangePasswordMutation() {
  const { mutateAsync, isPending } = useMutation({
    mutationFn: (request: ChangePasswordRequest) => {
      return accountService.changePassword(request)
    },
  })

  return { changePassword: mutateAsync, isLoading: isPending }
}
