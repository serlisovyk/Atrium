import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  CreateWorkspaceRequest,
  DeleteWorkspaceRequest,
  UpdateWorkspaceRequest,
} from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { workspacesService } from '../workspaces-service'

export const workspacesQueryOptions = queryOptions({
  queryKey: API_QUERY_KEYS.WORKSPACES,
  queryFn: () => workspacesService.list(),
})

export function workspaceQueryOptions(slug: string) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.workspace(slug),
    queryFn: () => workspacesService.open(slug),
  })
}

export function useWorkspacesQuery() {
  const { data, isPending } = useQuery(workspacesQueryOptions)

  return { workspaces: data?.workspaces ?? [], isPending }
}

export function useCreateWorkspaceMutation() {
  const queryClient = useQueryClient()

  const { mutateAsync: createWorkspace, isPending } = useMutation({
    mutationFn: (request: CreateWorkspaceRequest) => {
      return workspacesService.create(request)
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.WORKSPACES,
      })
    },
  })

  return { createWorkspace, isPending }
}

export function useUpdateWorkspaceMutation(slug: string) {
  const queryClient = useQueryClient()

  const { mutateAsync: updateWorkspace, isPending } = useMutation({
    mutationFn: (request: UpdateWorkspaceRequest) => {
      return workspacesService.update(slug, request)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: API_QUERY_KEYS.workspace(slug) })

      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.WORKSPACES,
      })
    },
  })

  return { updateWorkspace, isPending }
}

export function useDeleteWorkspaceMutation(slug: string) {
  const queryClient = useQueryClient()

  const { mutateAsync: deleteWorkspace, isPending } = useMutation({
    mutationFn: (request: DeleteWorkspaceRequest) => {
      return workspacesService.remove(slug, request)
    },
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: API_QUERY_KEYS.workspace(slug) })

      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.WORKSPACES,
      })
    },
  })

  return { deleteWorkspace, isPending }
}
