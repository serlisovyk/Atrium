import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ProjectResponse,
  ProjectsResponse,
  SavedResponse,
  TasksResponse,
} from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { savedService } from '../saved-service'
import type { SaveProjectContext, SaveTaskContext, SaveVariables } from '../types'
import {
  patchProjectListSaved,
  patchProjectSaved,
  patchTaskSaved,
  removeSavedItem,
} from '../utils'

function sendTaskSaved({ id, isSaved }: SaveVariables) {
  if (isSaved) return savedService.saveTask(id)

  return savedService.removeTask(id)
}

function sendProjectSaved({ id, isSaved }: SaveVariables) {
  if (isSaved) return savedService.saveProject(id)

  return savedService.removeProject(id)
}

export function useSavedQuery() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.SAVED,
    queryFn: () => savedService.list(),
  })

  return { items: data?.items, isPending, isError, refetch }
}

export function useSaveTaskMutation(slug: string, key: string) {
  const queryClient = useQueryClient()

  const tasksKey = API_QUERY_KEYS.projectTasks(slug, key)

  const { mutate: setTaskSaved, isError } = useMutation({
    mutationFn: sendTaskSaved,
    onMutate: async ({ id, isSaved }): Promise<SaveTaskContext> => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: tasksKey, exact: true }),
        queryClient.cancelQueries({ queryKey: API_QUERY_KEYS.SAVED }),
      ])

      const previousTasks = queryClient.getQueryData<TasksResponse>(tasksKey)
      const previousSaved = queryClient.getQueryData<SavedResponse>(
        API_QUERY_KEYS.SAVED,
      )

      queryClient.setQueryData<TasksResponse>(tasksKey, (list) =>
        patchTaskSaved(list, id, isSaved),
      )

      if (!isSaved) {
        queryClient.setQueryData<SavedResponse>(API_QUERY_KEYS.SAVED, (list) =>
          removeSavedItem(list, id),
        )
      }

      return { previousTasks, previousSaved }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData<TasksResponse>(tasksKey, context?.previousTasks)
      queryClient.setQueryData<SavedResponse>(
        API_QUERY_KEYS.SAVED,
        context?.previousSaved,
      )
    },
    meta: { invalidates: [tasksKey, API_QUERY_KEYS.SAVED] },
  })

  return { setTaskSaved, isError }
}

export function useSaveProjectMutation(slug: string, key: string) {
  const queryClient = useQueryClient()

  const projectKey = API_QUERY_KEYS.project(slug, key)
  const projectsKey = API_QUERY_KEYS.projects(slug)

  const { mutate: setProjectSaved, isError } = useMutation({
    mutationFn: sendProjectSaved,
    onMutate: async ({ id, isSaved }): Promise<SaveProjectContext> => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: projectKey, exact: true }),
        queryClient.cancelQueries({ queryKey: projectsKey, exact: true }),
        queryClient.cancelQueries({ queryKey: API_QUERY_KEYS.SAVED }),
      ])

      const previousProject = queryClient.getQueryData<ProjectResponse>(projectKey)
      const previousProjects =
        queryClient.getQueryData<ProjectsResponse>(projectsKey)
      const previousSaved = queryClient.getQueryData<SavedResponse>(
        API_QUERY_KEYS.SAVED,
      )

      queryClient.setQueryData<ProjectResponse>(projectKey, (response) =>
        patchProjectSaved(response, isSaved),
      )

      queryClient.setQueryData<ProjectsResponse>(projectsKey, (list) =>
        patchProjectListSaved(list, id, isSaved),
      )

      if (!isSaved) {
        queryClient.setQueryData<SavedResponse>(API_QUERY_KEYS.SAVED, (list) =>
          removeSavedItem(list, id),
        )
      }

      return { previousProject, previousProjects, previousSaved }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData<ProjectResponse>(projectKey, context?.previousProject)
      queryClient.setQueryData<ProjectsResponse>(
        projectsKey,
        context?.previousProjects,
      )
      queryClient.setQueryData<SavedResponse>(
        API_QUERY_KEYS.SAVED,
        context?.previousSaved,
      )
    },
    meta: { invalidates: [projectsKey, API_QUERY_KEYS.SAVED] },
  })

  return { setProjectSaved, isError }
}
