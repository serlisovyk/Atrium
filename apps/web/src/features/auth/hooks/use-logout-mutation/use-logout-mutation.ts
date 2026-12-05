import { useMutation, useQueryClient } from '@tanstack/react-query'
import { authService } from '../../auth-service'
import { closeSession } from '../../utils'

export function useLogoutMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: () => closeSession(queryClient),
  })
}
