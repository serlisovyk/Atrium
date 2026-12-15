import { useMutation, useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { trashService } from '../trash-service'

export function useTrashQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectTrash(slug, key),
    queryFn: () => trashService.list(slug, key),
  })

  return { tasks: data?.tasks, isPending, isError, refetch }
}

export function usePurgeTaskMutation(slug: string, key: string) {
  const { mutate: purgeTask, isError } = useMutation({
    mutationFn: (number: number) => trashService.purge(slug, key, number),
    meta: { invalidates: [API_QUERY_KEYS.projectTrash(slug, key)] },
  })

  return { purgeTask, isError }
}

export function useEmptyTrashMutation(slug: string, key: string) {
  const { mutate: emptyTrash, isError } = useMutation({
    mutationFn: () => trashService.empty(slug, key),
    meta: { invalidates: [API_QUERY_KEYS.projectTrash(slug, key)] },
  })

  return { emptyTrash, isError }
}
