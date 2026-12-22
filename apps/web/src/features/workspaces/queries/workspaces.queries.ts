import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import type {
  CreateWorkspaceRequest,
  DeleteWorkspaceRequest,
  UpdateWorkspaceRequest,
  WorkspaceResponse,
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
    refetchOnMount: false,
  })
}

export function useWorkspacesQuery() {
  const { data, isPending } = useQuery(workspacesQueryOptions)

  return { workspaces: data?.workspaces ?? [], isPending }
}

export function useWorkspaceQuery(slug: string) {
  const { data } = useSuspenseQuery(workspaceQueryOptions(slug))

  return { workspace: data.workspace }
}

export function useOpenedWorkspaceQuery(slug: string | undefined) {
  const { data } = useQuery({
    ...workspaceQueryOptions(slug ?? ''),
    enabled: slug !== undefined,
    staleTime: Infinity,
  })

  return { workspace: data?.workspace }
}

export function useCreateWorkspaceMutation() {
  const { mutateAsync: createWorkspace, isPending } = useMutation({
    mutationFn: (request: CreateWorkspaceRequest) => {
      return workspacesService.create(request)
    },
    meta: { invalidates: [API_QUERY_KEYS.WORKSPACES] },
  })

  return { createWorkspace, isPending }
}

export function useUpdateWorkspaceMutation(slug: string) {
  const { mutateAsync: updateWorkspace, isPending } = useMutation({
    mutationFn: (request: UpdateWorkspaceRequest) => {
      return workspacesService.update(slug, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.WORKSPACES] },
  })

  return { updateWorkspace, isPending }
}

export function useSetWorkspaceIconMutation(slug: string) {
  const queryClient = useQueryClient()

  const {
    mutate: setPicture,
    isPending,
    error,
    reset,
  } = useMutation({
    mutationFn: (fileId: string) => workspacesService.setIcon(slug, fileId),
    meta: { invalidates: [API_QUERY_KEYS.WORKSPACES] },
    onSuccess: (response) => {
      queryClient.setQueryData(API_QUERY_KEYS.workspace(slug), response)
    },
  })

  return { setPicture, isPending, error, reset }
}

export function useRemoveWorkspaceIconMutation(slug: string) {
  const queryClient = useQueryClient()

  const {
    mutate: removePicture,
    isPending,
    isError,
    reset,
  } = useMutation({
    mutationFn: () => workspacesService.removeIcon(slug),
    meta: { invalidates: [API_QUERY_KEYS.WORKSPACES] },
    onSuccess: () => {
      queryClient.setQueryData<WorkspaceResponse>(
        API_QUERY_KEYS.workspace(slug),
        (current) =>
          current && { workspace: { ...current.workspace, iconUrl: null } },
      )
    },
  })

  return { removePicture, isPending, isError, reset }
}

export function useDeleteWorkspaceMutation(slug: string) {
  const { mutateAsync: deleteWorkspace, isPending } = useMutation({
    mutationFn: (request: DeleteWorkspaceRequest) => {
      return workspacesService.remove(slug, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.WORKSPACES] },
  })

  return { deleteWorkspace, isPending }
}
