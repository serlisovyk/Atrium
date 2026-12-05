import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { DeleteWorkspaceRequest } from '@atrium/shared'
import {
  workspaceQueryOptions,
  workspacesQueryOptions,
} from '../../workspaces-query'
import { workspacesService } from '../../workspaces-service'

export function useDeleteWorkspaceMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: DeleteWorkspaceRequest) => {
      return workspacesService.remove(slug, request)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: workspaceQueryOptions(slug).queryKey })

      return queryClient.invalidateQueries({
        queryKey: workspacesQueryOptions.queryKey,
      })
    },
  })
}
