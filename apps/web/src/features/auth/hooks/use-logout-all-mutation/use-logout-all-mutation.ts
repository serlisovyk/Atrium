import { useMutation, useQueryClient } from '@tanstack/react-query'
import { authService } from '../../auth-service'
import { closeSession } from '../../utils'

export function useLogoutAllMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => authService.logoutAll(),
    onSuccess: () => closeSession(queryClient),
  })
}
