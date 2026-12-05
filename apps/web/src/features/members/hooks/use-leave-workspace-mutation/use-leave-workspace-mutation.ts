import { useMutation, useQueryClient } from '@tanstack/react-query'
import { workspacesQueryOptions } from '@features/workspaces'
import { membersService } from '../../members-service'

export function useLeaveWorkspaceMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => membersService.leave(slug),
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: workspacesQueryOptions.queryKey,
      })
    },
  })
}
