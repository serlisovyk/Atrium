import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query'
import {
  LIST_PAGE_SIZE_DEFAULT,
  LIST_PAGE_SIZE_MAX,
  SAVED_KIND,
  type ProjectResponse,
  type ProjectsResponse,
  type SavedResponse,
  type TasksResponse,
} from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { getNextPage } from '@shared/utils/get-next-page'
import { SAVED_FIRST_PAGE } from '../constants'
import { savedService } from '../saved-service'
import type {
  SaveContext,
  SaveProjectContext,
  SaveTaskContext,
  SaveVariables,
  SavedProjects,
} from '../types'
import {
  patchProjectListSaved,
  patchProjectSaved,
  patchTaskSaved,
  removeSavedItem,
  removeSavedItemFromPages,
} from '../utils'

function readSavedCaches(queryClient: QueryClient) {
  return {
    previousSavedList: queryClient.getQueryData<InfiniteData<SavedResponse>>(
      API_QUERY_KEYS.SAVED_LIST,
    ),
    previousSavedProjects: queryClient.getQueryData<SavedProjects>(
      API_QUERY_KEYS.SAVED_PROJECTS,
    ),
  }
}

function removeFromSavedCaches(queryClient: QueryClient, objectId: string) {
  queryClient.setQueryData<InfiniteData<SavedResponse>>(
    API_QUERY_KEYS.SAVED_LIST,
    (data) => removeSavedItemFromPages(data, objectId),
  )
  queryClient.setQueryData<SavedProjects>(API_QUERY_KEYS.SAVED_PROJECTS, (list) =>
    removeSavedItem(list, objectId),
  )
}

function restoreSavedCaches(
  queryClient: QueryClient,
  context: SaveContext | undefined,
) {
  queryClient.setQueryData<InfiniteData<SavedResponse>>(
    API_QUERY_KEYS.SAVED_LIST,
    context?.previousSavedList,
  )
  queryClient.setQueryData<SavedProjects>(
    API_QUERY_KEYS.SAVED_PROJECTS,
    context?.previousSavedProjects,
  )
}

function sendTaskSaved({ id, isSaved }: SaveVariables) {
  if (isSaved) return savedService.saveTask(id)

  return savedService.removeTask(id)
}

function sendProjectSaved({ id, isSaved }: SaveVariables) {
  if (isSaved) return savedService.saveProject(id)

  return savedService.removeProject(id)
}

async function readAllSavedProjects(
  page = SAVED_FIRST_PAGE,
): Promise<SavedProjects> {
  const answer = await savedService.list({
    kind: SAVED_KIND.PROJECT,
    page,
    pageSize: LIST_PAGE_SIZE_MAX,
  })

  if (getNextPage(answer) === undefined) return { items: answer.items }

  const rest = await readAllSavedProjects(page + 1)

  return { items: [...answer.items, ...rest.items] }
}

export function useSavedQuery() {
  const {
    data,
    isPending,
    isError,
    hasNextPage: hasMore,
    isFetchingNextPage: isLoadingMore,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: API_QUERY_KEYS.SAVED_LIST,
    queryFn: ({ pageParam }) =>
      savedService.list({ page: pageParam, pageSize: LIST_PAGE_SIZE_DEFAULT }),
    initialPageParam: SAVED_FIRST_PAGE,
    getNextPageParam: getNextPage,
  })

  const items = data?.pages.flatMap((page) => page.items)

  const loadMore = () => {
    void fetchNextPage()
  }

  return { items, hasMore, isLoadingMore, isPending, isError, loadMore, refetch }
}

export function useSavedProjectsQuery() {
  const { data } = useQuery({
    queryKey: API_QUERY_KEYS.SAVED_PROJECTS,
    queryFn: () => readAllSavedProjects(),
  })

  return { items: data?.items }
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
      const previousSaved = readSavedCaches(queryClient)

      queryClient.setQueryData<TasksResponse>(tasksKey, (list) =>
        patchTaskSaved(list, id, isSaved),
      )

      if (!isSaved) removeFromSavedCaches(queryClient, id)

      return { previousTasks, ...previousSaved }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData<TasksResponse>(tasksKey, context?.previousTasks)
      restoreSavedCaches(queryClient, context)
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
      const previousSaved = readSavedCaches(queryClient)

      queryClient.setQueryData<ProjectResponse>(projectKey, (response) =>
        patchProjectSaved(response, isSaved),
      )

      queryClient.setQueryData<ProjectsResponse>(projectsKey, (list) =>
        patchProjectListSaved(list, id, isSaved),
      )

      if (!isSaved) removeFromSavedCaches(queryClient, id)

      return { previousProject, previousProjects, ...previousSaved }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData<ProjectResponse>(projectKey, context?.previousProject)
      queryClient.setQueryData<ProjectsResponse>(
        projectsKey,
        context?.previousProjects,
      )
      restoreSavedCaches(queryClient, context)
    },
    meta: { invalidates: [projectsKey, API_QUERY_KEYS.SAVED] },
  })

  return { setProjectSaved, isError }
}
