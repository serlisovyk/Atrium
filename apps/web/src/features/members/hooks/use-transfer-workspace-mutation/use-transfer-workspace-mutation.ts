import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { TransferWorkspaceRequest } from '@atrium/shared'
import { workspacesQueryOptions } from '@features/workspaces'
import { membersQueryOptions } from '../../members-query'
import { membersService } from '../../members-service'

export function useTransferWorkspaceMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: TransferWorkspaceRequest) => {
      return membersService.transfer(slug, request)
    },
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: workspacesQueryOptions.queryKey }),
        queryClient.invalidateQueries({
          queryKey: membersQueryOptions(slug).queryKey,
        }),
      ])
    },
  })
}
