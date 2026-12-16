import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { SEARCH_QUERY_MIN_LENGTH } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { searchService } from '../search-service'

export function useSearchQuery(slug: string, searchTerm: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.workspaceSearch(slug, searchTerm),
    queryFn: ({ signal }) => searchService.search(slug, searchTerm, signal),
    enabled: searchTerm.length >= SEARCH_QUERY_MIN_LENGTH,
    placeholderData: keepPreviousData,
  })

  return { response: data, isPending, isError, refetch }
}
