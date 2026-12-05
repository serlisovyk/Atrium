import { useMutation } from '@tanstack/react-query'
import type { ChangePasswordRequest } from '@atrium/shared'
import { accountService } from '../../account-service'

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (request: ChangePasswordRequest) => {
      return accountService.changePassword(request)
    },
  })
}
