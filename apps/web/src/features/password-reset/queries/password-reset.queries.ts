import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ERROR_CODE, type ResetPasswordRequest } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { API_QUERY_KEYS } from '@shared/config'
import { passwordResetService } from '../password-reset-service'

export function useResetLinkQuery(token: string) {
  const {
    error,
    isPending,
    isError: isRequestFailed,
    refetch,
  } = useQuery({
    queryKey: API_QUERY_KEYS.passwordReset(token),
    queryFn: () => passwordResetService.check(token),
    retry: false,
  })

  const isInvalid =
    isRequestFailed && parseApiError(error).code === ERROR_CODE.NOT_FOUND

  const isError = isRequestFailed && !isInvalid

  return { isPending, isInvalid, isError, refetch }
}

export function useResetPasswordMutation(token: string) {
  const queryClient = useQueryClient()

  const { mutateAsync: resetPassword, isPending } = useMutation({
    mutationFn: (request: ResetPasswordRequest) => {
      return passwordResetService.reset(token, request)
    },
    onError: (error) => {
      if (parseApiError(error).code !== ERROR_CODE.NOT_FOUND) return

      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.passwordReset(token),
      })
    },
  })

  return { resetPassword, isPending }
}
