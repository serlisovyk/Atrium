import { matchQuery, type Query, type QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@shared/session'
import { API_QUERY_KEYS } from '@shared/config'

function isUserQuery(query: Query) {
  return !matchQuery({ queryKey: API_QUERY_KEYS.SESSION }, query)
}

export function closeSession(queryClient: QueryClient) {
  useAuthStore.getState().clear()
  queryClient.removeQueries({ predicate: isUserQuery })
  queryClient.setQueryData(API_QUERY_KEYS.SESSION, null)
}
