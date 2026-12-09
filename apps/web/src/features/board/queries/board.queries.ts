import { useQuery, useQueryClient } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { boardService } from '../board-service'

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
