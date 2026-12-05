import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { UpdateWorkspaceRequest } from '@atrium/shared'
import {
  workspaceQueryOptions,
  workspacesQueryOptions,
} from '../../workspaces-query'
import { workspacesService } from '../../workspaces-service'

export function useUpdateWorkspaceMutation(slug: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: UpdateWorkspaceRequest) => {
      return workspacesService.update(slug, request)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: workspaceQueryOptions(slug).queryKey })

      return queryClient.invalidateQueries({
        queryKey: workspacesQueryOptions.queryKey,
      })
    },
  })
}
