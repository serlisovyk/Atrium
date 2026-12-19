import {
  queryOptions,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { BoardResponse } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { PREFETCH_STALE_TIME } from '@shared/constants'
import { boardService } from '../board-service'
import type { MoveCardVariables } from '../types'
import { canPlaceTask, placeTask } from '../utils'

export function boardQueryOptions(
  queryClient: QueryClient,
  slug: string,
  key: string,
  sprint?: string,
) {
  return queryOptions({
    queryKey: API_QUERY_KEYS.projectBoard(slug, key, sprint),
    queryFn: async () => {
      const board = await boardService.read(slug, key, sprint)

      queryClient.setQueryData(API_QUERY_KEYS.projectStatuses(slug, key), {
        statuses: board.statuses,
      })

      return board
    },
    staleTime: PREFETCH_STALE_TIME,
  })
}

export function useBoardQuery(slug: string, key: string, sprint?: string) {
  const queryClient = useQueryClient()

  const { data, isPending, isError, refetch } = useQuery(
    boardQueryOptions(queryClient, slug, key, sprint),
  )

  return { board: data, isPending, isError, refetch }
}

export function useMoveCardMutation(slug: string, key: string) {
  const queryClient = useQueryClient()

  const { mutate: moveCard } = useMutation({
    mutationFn: ({ number, placement }: MoveCardVariables) => {
      const { statusId, beforeId, afterId } = placement

      return boardService.move(slug, key, number, { statusId, beforeId, afterId })
    },
    onMutate: async ({ placement }) => {
      const queryKey = API_QUERY_KEYS.projectBoard(slug, key)

      await queryClient.cancelQueries({ queryKey })

      const previousBoards = queryClient.getQueriesData<BoardResponse>({ queryKey })

      queryClient.setQueriesData<BoardResponse>({ queryKey }, (board) => {
        if (!board || !canPlaceTask(board.tasks, placement)) return board

        return { ...board, tasks: placeTask(board.tasks, placement) }
      })

      return { previousBoards }
    },
    onError: (_error, _variables, context) => {
      context?.previousBoards.forEach(([queryKey, board]) => {
        queryClient.setQueryData<BoardResponse>(queryKey, board)
      })
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { moveCard }
}
