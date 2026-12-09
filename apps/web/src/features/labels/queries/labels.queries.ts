import { useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { labelsService } from '../labels-service'

export function useLabelsQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectLabels(slug, key),
    queryFn: () => labelsService.list(slug, key),
  })

  return { labels: data?.labels, isPending, isError, refetch }
}
