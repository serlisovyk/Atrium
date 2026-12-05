import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { LoginRequest } from '@atrium/shared'
import { authService } from '../../auth-service'
import { openSession } from '../../utils'

export function useLoginMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: LoginRequest) => authService.login(request),
    onSuccess: (authResponse) => openSession(queryClient, authResponse),
  })
}
