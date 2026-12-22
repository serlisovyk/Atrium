import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  AccountResponse,
  ChangePasswordRequest,
  UpdateAccountRequest,
  User,
} from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { accountService } from '../account-service'
import { PEOPLE_QUERY_KEYS } from '../constants'
import { dropAvatar } from '../utils/drop-avatar'

export function useAccountQuery() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.ACCOUNT,
    queryFn: () => accountService.getAccount(),
  })

  return { user: data?.user, isPending, isError, refetch }
}

export function useUpdateAccountMutation() {
  const queryClient = useQueryClient()

  const { mutateAsync: updateAccount, isPending } = useMutation({
    mutationFn: (request: UpdateAccountRequest) => {
      return accountService.updateAccount(request)
    },
    onSuccess: (response) => {
      queryClient.setQueryData(API_QUERY_KEYS.SESSION, response.user)
      queryClient.setQueryData(API_QUERY_KEYS.ACCOUNT, response)
    },
  })

  return { updateAccount, isPending }
}

export function useSetAvatarMutation() {
  const queryClient = useQueryClient()

  const {
    mutate: setAvatar,
    isPending,
    error,
    reset,
  } = useMutation({
    mutationFn: (fileId: string) => accountService.setAvatar(fileId),
    meta: { invalidates: PEOPLE_QUERY_KEYS },
    onSuccess: (response) => {
      queryClient.setQueryData(API_QUERY_KEYS.SESSION, response.user)
      queryClient.setQueryData(API_QUERY_KEYS.ACCOUNT, response)
    },
  })

  return { setAvatar, isPending, error, reset }
}

export function useRemoveAvatarMutation() {
  const queryClient = useQueryClient()

  const {
    mutate: removeAvatar,
    isPending,
    isError,
    reset,
  } = useMutation({
    mutationFn: () => accountService.removeAvatar(),
    meta: { invalidates: PEOPLE_QUERY_KEYS },
    onSuccess: () => {
      queryClient.setQueryData<User | null>(API_QUERY_KEYS.SESSION, (user) => {
        return user && dropAvatar(user)
      })
      queryClient.setQueryData<AccountResponse>(
        API_QUERY_KEYS.ACCOUNT,
        (account) => account && { user: dropAvatar(account.user) },
      )
    },
  })

  return { removeAvatar, isPending, isError, reset }
}

export function useChangePasswordMutation() {
  const { mutateAsync: changePassword, isPending } = useMutation({
    mutationFn: (request: ChangePasswordRequest) => {
      return accountService.changePassword(request)
    },
  })

  return { changePassword, isPending }
}
