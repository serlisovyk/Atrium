import {
  queryOptions,
  useMutation,
  useQuery,
  useSuspenseQuery,
} from '@tanstack/react-query'
import type {
  AddProjectGuestRequest,
  CreateProjectRequest,
  DeleteProjectRequest,
  UpdateProjectRequest,
} from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { projectsService } from '../projects-service'

export function projectQueryOptions(slug: string, key: string) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.project(slug, key),
    queryFn: () => projectsService.open(slug, key),
    refetchOnMount: false,
  })
}

export function useProjectsQuery(slug: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projects(slug),
    queryFn: () => projectsService.list(slug),
  })

  return { projects: data?.projects, isPending, isError, refetch }
}

export function useProjectQuery(slug: string, key: string) {
  const { data } = useSuspenseQuery(projectQueryOptions(slug, key))

  return { project: data.project }
}

export function useOpenedProjectQuery(
  slug: string | undefined,
  key: string | undefined,
) {
  const { data } = useQuery({
    ...projectQueryOptions(slug ?? '', key ?? ''),
    enabled: false,
  })

  return { project: data?.project }
}

export function useCreateProjectMutation(slug: string) {
  const { mutateAsync: createProject, isPending } = useMutation({
    mutationFn: (request: CreateProjectRequest) => {
      return projectsService.create(slug, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { createProject, isPending }
}

export function useCreateSampleProjectMutation(slug: string) {
  const { mutate: createSampleProject, isPending } = useMutation({
    mutationFn: () => projectsService.createSample(slug),
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { createSampleProject, isPending }
}

export function useProjectGuestsQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectGuests(slug, key),
    queryFn: () => projectsService.listGuests(slug, key),
  })

  return { guests: data?.guests, isPending, isError, refetch }
}

export function useAddProjectGuestMutation(slug: string, key: string) {
  const { mutateAsync: addGuest, isPending } = useMutation({
    mutationFn: (request: AddProjectGuestRequest) => {
      return projectsService.addGuest(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectGuests(slug, key)] },
  })

  return { addGuest, isPending }
}

export function useRemoveProjectGuestMutation(slug: string, key: string) {
  const { mutateAsync: removeGuest, isPending } = useMutation({
    mutationFn: (userId: string) => {
      return projectsService.removeGuest(slug, key, userId)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectGuests(slug, key)] },
  })

  return { removeGuest, isPending }
}

export function useUpdateProjectMutation(slug: string, key: string) {
  const { mutateAsync: updateProject, isPending } = useMutation({
    mutationFn: (request: UpdateProjectRequest) => {
      return projectsService.update(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { updateProject, isPending }
}

export function useArchiveProjectMutation(slug: string, key: string) {
  const {
    mutate: archiveProject,
    isPending,
    isError,
  } = useMutation({
    mutationFn: () => projectsService.archive(slug, key),
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { archiveProject, isPending, isError }
}

export function useRestoreProjectMutation(slug: string, key: string) {
  const {
    mutate: restoreProject,
    isPending,
    isError,
  } = useMutation({
    mutationFn: () => projectsService.restore(slug, key),
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { restoreProject, isPending, isError }
}

export function useDeleteProjectMutation(slug: string, key: string) {
  const { mutateAsync: deleteProject, isPending } = useMutation({
    mutationKey: API_QUERY_KEYS.DELETE_PROJECT,
    mutationFn: (request: DeleteProjectRequest) => {
      return projectsService.remove(slug, key, request)
    },
  })

  return { deleteProject, isPending }
}

export function useSetSprintsEnabledMutation(slug: string, key: string) {
  const {
    mutate: setSprintsEnabled,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (sprintsEnabled: boolean) => {
      return projectsService.update(slug, key, { sprintsEnabled })
    },
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { setSprintsEnabled, isPending, isError }
}

export function useSetProjectIconMutation(slug: string, key: string) {
  const {
    mutate: setPicture,
    isPending,
    error,
    reset,
  } = useMutation({
    mutationFn: (fileId: string) => projectsService.setIcon(slug, key, fileId),
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { setPicture, isPending, error, reset }
}

export function useRemoveProjectIconMutation(slug: string, key: string) {
  const {
    mutate: removePicture,
    isPending,
    isError,
    reset,
  } = useMutation({
    mutationFn: () => projectsService.removeIcon(slug, key),
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { removePicture, isPending, isError, reset }
}
