import { useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  BoardResponse,
  CreateStatusRequest,
  StatusesResponse,
} from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { statusesService } from '../statuses-service'
import type {
  DeleteStatusVariables,
  MoveStatusVariables,
  UpdateStatusVariables,
} from '../types'
import { moveStatusAfter } from '../utils'

export function useCreateStatusMutation(slug: string, key: string) {
  const { mutateAsync: createStatus, isPending } = useMutation({
    mutationFn: (request: CreateStatusRequest) => {
      return statusesService.create(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectStatuses(slug, key)] },
  })

  return { createStatus, isPending }
}

export function useUpdateStatusMutation(slug: string, key: string) {
  const { mutateAsync: updateStatus, isPending } = useMutation({
    mutationFn: ({ statusId, request }: UpdateStatusVariables) => {
      return statusesService.update(slug, key, statusId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectStatuses(slug, key)] },
  })

  return { updateStatus, isPending }
}

export function useDeleteStatusMutation(slug: string, key: string) {
  const { mutateAsync: deleteStatus, isPending } = useMutation({
    mutationFn: ({ statusId, moveTo }: DeleteStatusVariables) => {
      return statusesService.remove(slug, key, statusId, moveTo)
    },
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectStatuses(slug, key),
        API_QUERY_KEYS.projectTasks(slug, key),
      ],
    },
  })

  return { deleteStatus, isPending }
}

export function useMoveStatusMutation(slug: string, key: string) {
  const queryClient = useQueryClient()

  const {
    mutate: moveStatus,
    isPending,
    isError,
  } = useMutation({
    mutationFn: ({ statusId, request }: MoveStatusVariables) => {
      return statusesService.move(slug, key, statusId, request)
    },
    onMutate: async ({ statusId, request }) => {
      const statusesKey = API_QUERY_KEYS.projectStatuses(slug, key)
      const boardKey = API_QUERY_KEYS.projectBoard(slug, key)

      await queryClient.cancelQueries({ queryKey: statusesKey })
      await queryClient.cancelQueries({ queryKey: boardKey })

      const previousStatuses =
        queryClient.getQueryData<StatusesResponse>(statusesKey)
      const previousBoards = queryClient.getQueriesData<BoardResponse>({
        queryKey: boardKey,
      })

      queryClient.setQueryData<StatusesResponse>(statusesKey, (data) => {
        return (
          data && {
            statuses: moveStatusAfter(data.statuses, statusId, request.afterId),
          }
        )
      })
      queryClient.setQueriesData<BoardResponse>({ queryKey: boardKey }, (board) => {
        return (
          board && {
            ...board,
            statuses: moveStatusAfter(board.statuses, statusId, request.afterId),
          }
        )
      })

      return { previousStatuses, previousBoards }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData<StatusesResponse>(
        API_QUERY_KEYS.projectStatuses(slug, key),
        context?.previousStatuses,
      )
      context?.previousBoards.forEach(([queryKey, board]) => {
        queryClient.setQueryData<BoardResponse>(queryKey, board)
      })
    },
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectStatuses(slug, key),
        API_QUERY_KEYS.projectBoard(slug, key),
      ],
    },
  })

  return { moveStatus, isPending, isError }
}
