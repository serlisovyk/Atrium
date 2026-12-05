import type { ChangePasswordRequest } from '@atrium/shared'
import { useMutation } from '@tanstack/react-query'
import { accountService } from '../../account-service'

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (request: ChangePasswordRequest) =>
      accountService.changePassword(request),
  })
}
