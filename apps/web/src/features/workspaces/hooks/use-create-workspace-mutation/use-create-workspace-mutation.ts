import type { CreateWorkspaceRequest } from '@atrium/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { workspacesQueryOptions } from '../../workspaces-query'
import { workspacesService } from '../../workspaces-service'

export function useCreateWorkspaceMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CreateWorkspaceRequest) =>
      workspacesService.create(request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: workspacesQueryOptions.queryKey }),
  })
}
