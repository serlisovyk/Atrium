import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CreateWorkspaceRequest } from '@atrium/shared'
import { workspacesQueryOptions } from '../../workspaces-query'
import { workspacesService } from '../../workspaces-service'

export function useCreateWorkspaceMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CreateWorkspaceRequest) => {
      return workspacesService.create(request)
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: workspacesQueryOptions.queryKey,
      })
    },
  })
}
