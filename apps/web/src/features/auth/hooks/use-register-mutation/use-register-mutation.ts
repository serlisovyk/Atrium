import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { RegisterRequest } from '@atrium/shared'
import { authService } from '../../auth-service'
import { openSession } from '../../utils'

export function useRegisterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: RegisterRequest) => authService.register(request),
    onSuccess: (authResponse) => openSession(queryClient, authResponse),
  })
}
