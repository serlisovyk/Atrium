import {
  infiniteQueryOptions,
  queryOptions,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  CreateTaskRequest,
  CreateTimeEntryRequest,
  StartTimerRequest,
  Task,
  TaskCommentRequest,
  TaskLinksResponse,
  TasksResponse,
  UpdateTaskRequest,
} from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { API_QUERY_KEYS } from '@shared/config'
import { PREFETCH_STALE_TIME } from '@shared/constants'
import { getNextPage } from '@shared/utils/get-next-page'
import { FEED_FIRST_PAGE, TIME_ENTRIES_FIRST_PAGE } from '../constants'
import { tasksService } from '../tasks-service'
import type {
  AddTaskLinkVariables,
  CreateTaskFromTemplateVariables,
  MoveTaskStatusVariables,
  TaskLinksContext,
  TaskTextBase,
  UpdateCommentVariables,
  UpdateTaskVariables,
  UpdateTimeEntryVariables,
} from '../types'
import { getConflictTask } from '../utils/get-conflict-task'
import { getExpectedUpdatedAt } from '../utils/get-expected-updated-at'
import { getLinksRefetchInterval } from '../utils/get-links-refetch-interval'
import { patchTask } from '../utils/patch-task'
import { addTaskLink, removeTaskLink } from '../utils/patch-task-links'
import { parseTaskKey } from '../utils/parse-task-key'
import { replaceTask } from '../utils/replace-task'
import { toLinkRequest } from '../utils/to-link-request'

export function tasksQueryOptions(slug: string, key: string) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.projectTasks(slug, key),
    queryFn: () => tasksService.list(slug, key),
  })
}

export function useTasksQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery(
    tasksQueryOptions(slug, key),
  )

  return { tasks: data?.tasks, isPending, isError, refetch }
}

export function statusesQueryOptions(slug: string, key: string) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.projectStatuses(slug, key),
    queryFn: () => tasksService.listStatuses(slug, key),
  })
}

export function useStatusesQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery(
    statusesQueryOptions(slug, key),
  )

  return { statuses: data?.statuses, isPending, isError, refetch }
}

export function useTaskTemplatesQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectTaskTemplates(slug, key),
    queryFn: () => tasksService.listTemplates(slug, key),
  })

  return { templates: data?.templates, isPending, isError, refetch }
}

export function useUpdateTaskMutation(slug: string, key: string) {
  const queryClient = useQueryClient()

  const queryKey = API_QUERY_KEYS.projectTasks(slug, key)

  const patchList = (patch: (list: TasksResponse) => TasksResponse) => {
    queryClient.setQueryData<TasksResponse>(queryKey, (list) => list && patch(list))
  }

  const patchFields = (number: number, request: UpdateTaskRequest) => {
    patchList((list) => ({
      ...list,
      tasks: patchTask(list.tasks, number, request),
    }))
  }

  const takeTask = (task: Task) => {
    patchList((list) => ({ ...list, tasks: replaceTask(list.tasks, task) }))
  }

  const saveText = (
    number: number,
    request: UpdateTaskRequest,
    base: TaskTextBase,
  ) => {
    const list = queryClient.getQueryData<TasksResponse>(queryKey)
    const task = list?.tasks.find((item) => item.number === number)
    const expectedUpdatedAt = getExpectedUpdatedAt(task, base)

    patchFields(number, request)

    return tasksService.update(slug, key, number, {
      ...request,
      expectedUpdatedAt,
    })
  }

  const { mutateAsync: updateTask, isPending } = useMutation({
    mutationFn: ({ number, request, base }: UpdateTaskVariables) => {
      if (base) return saveText(number, request, base)

      return tasksService.update(slug, key, number, request)
    },
    onMutate: async ({ number, request, base }) => {
      await queryClient.cancelQueries({ queryKey, exact: true })

      const previousList = queryClient.getQueryData<TasksResponse>(queryKey)

      if (!base) patchFields(number, request)

      return { previousList }
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData<TasksResponse>(queryKey, context?.previousList)

      const conflictTask = getConflictTask(error)

      if (conflictTask) takeTask(conflictTask)

      void queryClient.invalidateQueries({ queryKey })
    },
    onSuccess: ({ task }) => takeTask(task),
    scope: { id: `task-update.${slug}.${key}` },
    meta: { invalidates: [queryKey] },
  })

  return { updateTask, isPending }
}

export function useMoveTaskStatusMutation(slug: string) {
  const queryClient = useQueryClient()

  const { mutate: moveTaskStatus } = useMutation({
    mutationFn: ({ projectKey, number, statusId }: MoveTaskStatusVariables) => {
      return tasksService.update(slug, projectKey, number, { statusId })
    },
    onSettled: async (_task, _error, { projectKey }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: API_QUERY_KEYS.projectTasks(slug, projectKey),
        }),
        queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.myTasks(slug) }),
      ])
    },
  })

  return { moveTaskStatus }
}

export function useDeleteTaskMutation(slug: string, key: string) {
  const {
    mutateAsync: deleteTask,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (number: number) => tasksService.remove(slug, key, number),
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { deleteTask, isPending, isError }
}

export function useRestoreTaskMutation(slug: string, key: string) {
  const {
    mutateAsync: restoreTask,
    isPending,
    isError,
    error,
  } = useMutation({
    mutationFn: (number: number) => tasksService.restore(slug, key, number),
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  const errorCode = error ? parseApiError(error).code : undefined

  return { restoreTask, isPending, isError, errorCode }
}

export function useCreateTaskMutation(slug: string, key: string) {
  const { mutateAsync: createTask, isPending } = useMutation({
    mutationFn: (request: CreateTaskRequest) => {
      return tasksService.create(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { createTask, isPending }
}

export function useCreateTaskFromTemplateMutation(slug: string, key: string) {
  const { mutateAsync: createTask, isPending } = useMutation({
    mutationFn: ({ templateId, request }: CreateTaskFromTemplateVariables) => {
      return tasksService.createFromTemplate(slug, key, templateId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { createTask, isPending }
}

export function taskFeedQueryOptions(slug: string, key: string, number: number) {
  return infiniteQueryOptions({
    queryKey: API_QUERY_KEYS.taskFeed(slug, key, number),
    queryFn: ({ pageParam }) => tasksService.feed(slug, key, number, pageParam),
    initialPageParam: FEED_FIRST_PAGE,
    getNextPageParam: ({ nextCursor }) => nextCursor ?? undefined,
    staleTime: PREFETCH_STALE_TIME,
  })
}

export function useTaskFeedQuery(slug: string, key: string, number: number) {
  const {
    data,
    isPending,
    isError,
    hasNextPage: hasOlder,
    isFetchingNextPage: isFetchingOlder,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery(taskFeedQueryOptions(slug, key, number))

  const items = data?.pages.flatMap((page) => page.items).reverse()

  const loadOlder = () => {
    void fetchNextPage()
  }

  return { items, hasOlder, isFetchingOlder, isPending, isError, loadOlder, refetch }
}

function invalidateLinksOf(queryClient: QueryClient, slug: string, taskKey: string) {
  const { projectKey, number } = parseTaskKey(taskKey)

  return queryClient.invalidateQueries({
    queryKey: API_QUERY_KEYS.taskLinks(slug, projectKey, number),
    exact: true,
  })
}

export function taskLinksQueryOptions(slug: string, key: string, number: number) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.taskLinks(slug, key, number),
    queryFn: () => tasksService.links(slug, key, number),
    staleTime: PREFETCH_STALE_TIME,
  })
}

export function useTaskLinksQuery(slug: string, key: string, number: number) {
  const { data, isPending, isError, refetch } = useQuery(
    taskLinksQueryOptions(slug, key, number),
  )

  return { links: data?.links, isPending, isError, refetch }
}

export function useAddTaskLinkMutation(slug: string, key: string, number: number) {
  const queryClient = useQueryClient()

  const queryKey = API_QUERY_KEYS.taskLinks(slug, key, number)

  const { mutateAsync: addLink } = useMutation({
    mutationFn: ({ group, targetKey }: AddTaskLinkVariables) => {
      const source = toLinkRequest(group, `${key}-${number}`, targetKey)

      return tasksService.createLink(
        slug,
        source.projectKey,
        source.number,
        source.request,
      )
    },
    onMutate: async ({ group, preview }): Promise<TaskLinksContext> => {
      await queryClient.cancelQueries({ queryKey, exact: true })

      const previous = queryClient.getQueryData<TaskLinksResponse>(queryKey)

      if (previous && preview) {
        queryClient.setQueryData<TaskLinksResponse>(queryKey, {
          links: addTaskLink(previous.links, group, preview),
        })
      }

      return { previous }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(queryKey, context?.previous)
    },
    onSuccess: (_data, { targetKey }) => {
      return invalidateLinksOf(queryClient, slug, targetKey)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { addLink }
}

export function useRemoveTaskLinkMutation(
  slug: string,
  key: string,
  number: number,
) {
  const queryClient = useQueryClient()

  const queryKey = API_QUERY_KEYS.taskLinks(slug, key, number)

  const { mutate: removeLink, isError } = useMutation({
    mutationFn: (linkId: string) => {
      return tasksService.removeLink(slug, key, number, linkId)
    },
    onMutate: async (linkId): Promise<TaskLinksContext> => {
      await queryClient.cancelQueries({ queryKey, exact: true })

      const previous = queryClient.getQueryData<TaskLinksResponse>(queryKey)

      if (previous) {
        queryClient.setQueryData<TaskLinksResponse>(queryKey, {
          links: removeTaskLink(previous.links, linkId),
        })
      }

      return { previous }
    },
    onError: (_error, _linkId, context) => {
      queryClient.setQueryData(queryKey, context?.previous)
    },
    onSuccess: (_data, linkId, context) => {
      const previousLinks = context.previous?.links

      if (!previousLinks) return

      const removedLink = Object.values(previousLinks)
        .flat()
        .find(({ id }) => id === linkId)

      if (removedLink) return invalidateLinksOf(queryClient, slug, removedLink.key)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { removeLink, isError }
}

export function useCreateCommentMutation(slug: string, key: string, number: number) {
  const { mutateAsync: createComment } = useMutation({
    mutationFn: (request: TaskCommentRequest) => {
      return tasksService.createComment(slug, key, number, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.taskFeed(slug, key, number)] },
  })

  return { createComment }
}

export function useUpdateCommentMutation(slug: string, key: string, number: number) {
  const { mutateAsync: updateComment } = useMutation({
    mutationFn: ({ commentId, request }: UpdateCommentVariables) => {
      return tasksService.updateComment(slug, key, number, commentId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.taskFeed(slug, key, number)] },
  })

  return { updateComment }
}

export function useDeleteCommentMutation(slug: string, key: string, number: number) {
  const { mutate: deleteComment, isError } = useMutation({
    mutationFn: (commentId: string) => {
      return tasksService.removeComment(slug, key, number, commentId)
    },
    meta: { invalidates: [API_QUERY_KEYS.taskFeed(slug, key, number)] },
  })

  return { deleteComment, isError }
}

export function taskTimeEntriesQueryOptions(
  slug: string,
  key: string,
  number: number,
) {
  return infiniteQueryOptions({
    queryKey: API_QUERY_KEYS.taskTimeEntries(slug, key, number),
    queryFn: ({ pageParam }) => {
      return tasksService.timeEntries(slug, key, number, pageParam)
    },
    initialPageParam: TIME_ENTRIES_FIRST_PAGE,
    getNextPageParam: getNextPage,
    staleTime: PREFETCH_STALE_TIME,
  })
}

export function useTimeEntriesQuery(slug: string, key: string, number: number) {
  const {
    data,
    isPending,
    isError,
    hasNextPage: hasMore,
    isFetchingNextPage: isLoadingMore,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery(taskTimeEntriesQueryOptions(slug, key, number))

  const entries = data?.pages.flatMap((page) => page.entries)

  const loadMore = () => {
    void fetchNextPage()
  }

  return { entries, hasMore, isLoadingMore, isPending, isError, loadMore, refetch }
}

export function useCreateTimeEntryMutation(
  slug: string,
  key: string,
  number: number,
) {
  const { mutateAsync: createTimeEntry } = useMutation({
    mutationFn: (request: CreateTimeEntryRequest) => {
      return tasksService.createTimeEntry(slug, key, number, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { createTimeEntry }
}

export function useUpdateTimeEntryMutation(
  slug: string,
  key: string,
  number: number,
) {
  const { mutateAsync: updateTimeEntry } = useMutation({
    mutationFn: ({ entryId, request }: UpdateTimeEntryVariables) => {
      return tasksService.updateTimeEntry(slug, key, number, entryId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { updateTimeEntry }
}

export function useDeleteTimeEntryMutation(
  slug: string,
  key: string,
  number: number,
) {
  const { mutate: deleteTimeEntry, isError } = useMutation({
    mutationFn: (entryId: string) => {
      return tasksService.removeTimeEntry(slug, key, number, entryId)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { deleteTimeEntry, isError }
}

export function useTimerQuery() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.TIMER,
    queryFn: () => tasksService.timer(),
  })

  return { timer: data?.timer, isPending, isError, refetch }
}

export function useStartTimerMutation(slug: string, key: string, number: number) {
  const { mutateAsync: startTimer, isPending } = useMutation({
    mutationFn: (request: StartTimerRequest) => {
      return tasksService.startTimer(slug, key, number, request)
    },
    meta: {
      invalidates: [API_QUERY_KEYS.TIMER, API_QUERY_KEYS.projectTasks(slug, key)],
    },
  })

  return { startTimer, isPending }
}

export function useStopTimerMutation(slug: string, key: string) {
  const { mutateAsync: stopTimer, isPending } = useMutation({
    mutationFn: () => tasksService.stopTimer(),
    meta: {
      invalidates: [API_QUERY_KEYS.TIMER, API_QUERY_KEYS.projectTasks(slug, key)],
    },
  })

  return { stopTimer, isPending }
}

export function useTaskAttachmentsQuery(slug: string, key: string, number: number) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.taskAttachments(slug, key, number),
    queryFn: () => tasksService.attachments(slug, key, number),
    refetchInterval: (query) => {
      return getLinksRefetchInterval(query.state.data?.attachments, Date.now())
    },
  })

  return { attachments: data?.attachments, isPending, isError, refetch }
}

export function useAddAttachmentMutation(slug: string, key: string, number: number) {
  const { mutateAsync: addAttachment } = useMutation({
    mutationFn: (fileId: string) => {
      return tasksService.createAttachment(slug, key, number, { fileId })
    },
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectTasks(slug, key),
        API_QUERY_KEYS.myTasks(slug),
      ],
    },
  })

  return { addAttachment }
}

export function useRemoveAttachmentMutation(
  slug: string,
  key: string,
  number: number,
) {
  const { mutateAsync: removeAttachment, isError } = useMutation({
    mutationFn: (attachmentId: string) => {
      return tasksService.removeAttachment(slug, key, number, attachmentId)
    },
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectTasks(slug, key),
        API_QUERY_KEYS.myTasks(slug),
      ],
    },
  })

  return { removeAttachment, isError }
}
