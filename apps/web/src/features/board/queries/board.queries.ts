import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { BoardResponse } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { boardService } from '../board-service'
import type { MoveCardVariables } from '../types'
import { placeTask } from '../utils'

export function useBoardQuery(slug: string, key: string) {
  const queryClient = useQueryClient()

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectBoard(slug, key),
    queryFn: async () => {
      const board = await boardService.read(slug, key)

      queryClient.setQueryData(API_QUERY_KEYS.projectStatuses(slug, key), {
        statuses: board.statuses,
      })

      return board
    },
  })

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

      const previousBoard = queryClient.getQueryData<BoardResponse>(queryKey)

      queryClient.setQueryData<BoardResponse>(queryKey, (board) => {
        return board && { ...board, tasks: placeTask(board.tasks, placement) }
      })

      return { previousBoard }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData<BoardResponse>(
        API_QUERY_KEYS.projectBoard(slug, key),
        context?.previousBoard,
      )
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTasks(slug, key)] },
  })

  return { moveCard }
}
