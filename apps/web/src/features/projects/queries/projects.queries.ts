import {
  queryOptions,
  useMutation,
  useQuery,
  useSuspenseQuery,
} from '@tanstack/react-query'
import type { CreateProjectRequest } from '@atrium/shared'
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

export function useCreateProjectMutation(slug: string) {
  const { mutateAsync: createProject, isPending } = useMutation({
    mutationFn: (request: CreateProjectRequest) => {
      return projectsService.create(slug, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projects(slug)] },
  })

  return { createProject, isPending }
}
